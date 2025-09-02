"""
文献管理API路由
"""

from typing import List, Optional, Dict
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel
import asyncio

from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.user import User
from app.models.project import Project
from app.models.literature import Literature, LiteratureSegment
from app.models.task import Task
from app.services.literature_collector import LiteratureCollector
from app.services.pdf_processor import PDFProcessor
from app.services.ai_service import AIService
from app.tasks.literature_tasks import start_literature_collection_task

router = APIRouter()

class LiteratureCollectionRequest(BaseModel):
    project_id: int
    keywords: List[str]
    max_count: Optional[int] = 1000
    sources: List[str] = ["semantic_scholar", "google_scholar"]

class LiteratureResponse(BaseModel):
    id: int
    title: str
    authors: List[str]
    abstract: Optional[str]
    journal: Optional[str]
    publication_year: Optional[int]
    citation_count: int
    quality_score: float
    relevance_score: Optional[float]
    is_processed: bool

class CollectionTaskResponse(BaseModel):
    task_id: int
    message: str
    estimated_duration: int

@router.post("/collect", response_model=CollectionTaskResponse)
async def start_literature_collection(
    request: LiteratureCollectionRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """启动文献采集任务"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == request.project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 检查会员限制
    membership = current_user.membership
    if membership:
        if membership.membership_type.value == "free" and request.max_count > 1000:
            request.max_count = 1000
        elif membership.membership_type.value == "premium" and request.max_count > 2000:
            request.max_count = 2000
    
    # 创建任务
    task = Task(
        project_id=request.project_id,
        task_type="literature_collection",
        title=f"文献采集 - {', '.join(request.keywords)}",
        description=f"采集关键词相关文献，最大数量：{request.max_count}",
        config={
            "keywords": request.keywords,
            "max_count": request.max_count,
            "sources": request.sources
        },
        status="pending",
        estimated_duration=300  # 预估5分钟
    )
    
    db.add(task)
    db.commit()
    db.refresh(task)
    
    # 启动后台任务
    background_tasks.add_task(
        start_literature_collection_task,
        task.id,
        request.keywords,
        request.max_count,
        request.sources
    )
    
    return CollectionTaskResponse(
        task_id=task.id,
        message="文献采集任务已启动",
        estimated_duration=300
    )

@router.get("/project/{project_id}", response_model=List[LiteratureResponse])
async def get_project_literature(
    project_id: int,
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取项目文献列表"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 分页查询文献
    offset = (page - 1) * page_size
    literature_list = db.query(Literature).filter(
        Literature.projects.any(id=project_id)
    ).order_by(Literature.quality_score.desc()).offset(offset).limit(page_size).all()
    
    literature_responses = []
    for lit in literature_list:
        literature_responses.append(LiteratureResponse(
            id=lit.id,
            title=lit.title,
            authors=lit.authors or [],
            abstract=lit.abstract,
            journal=lit.journal,
            publication_year=lit.publication_year,
            citation_count=lit.citation_count or 0,
            quality_score=lit.quality_score or 0.0,
            relevance_score=None,  # TODO: 从项目关联表获取
            is_processed=lit.is_parsed
        ))
    
    return literature_responses

@router.post("/project/{project_id}/start-processing")
async def start_literature_processing(
    project_id: int,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """启动文献处理任务"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 检查是否有文献需要处理
    unprocessed_literature = db.query(Literature).filter(
        Literature.projects.any(id=project_id),
        Literature.is_parsed == False
    ).count()
    
    if unprocessed_literature == 0:
        raise HTTPException(status_code=400, detail="没有需要处理的文献")
    
    # 创建处理任务
    task = Task(
        project_id=project_id,
        task_type="structure_extraction",
        title="文献轻结构化处理",
        description=f"处理 {unprocessed_literature} 篇文献",
        config={"literature_count": unprocessed_literature},
        status="pending",
        estimated_duration=unprocessed_literature * 30  # 每篇文献预估30秒
    )
    
    db.add(task)
    db.commit()
    db.refresh(task)
    
    # 启动后台任务
    from app.tasks.literature_tasks import start_literature_processing_task
    background_tasks.add_task(start_literature_processing_task, task.id)
    
    return {
        "task_id": task.id,
        "message": "文献处理任务已启动",
        "literature_count": unprocessed_literature
    }

@router.get("/{literature_id}/segments")
async def get_literature_segments(
    literature_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取文献的结构化段落"""
    
    # 验证文献访问权限（通过项目所有权）
    literature = db.query(Literature).filter(Literature.id == literature_id).first()
    if not literature:
        raise HTTPException(status_code=404, detail="文献不存在")
    
    # 检查用户是否有权限访问此文献
    user_projects = [p.id for p in current_user.projects]
    literature_projects = [p.id for p in literature.projects]
    
    if not any(pid in user_projects for pid in literature_projects):
        raise HTTPException(status_code=403, detail="无权限访问此文献")
    
    # 获取文献段落
    segments = db.query(LiteratureSegment).filter(
        LiteratureSegment.literature_id == literature_id
    ).order_by(LiteratureSegment.segment_type, LiteratureSegment.paragraph_index).all()
    
    segment_list = []
    for segment in segments:
        segment_list.append({
            "id": segment.id,
            "segment_type": segment.segment_type,
            "section_title": segment.section_title,
            "content": segment.content,
            "page_number": segment.page_number,
            "extraction_confidence": segment.extraction_confidence,
            "structured_data": segment.structured_data
        })
    
    return {"segments": segment_list}

@router.get("/project/{project_id}/statistics")
async def get_project_literature_statistics(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取项目文献统计信息"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 统计文献信息
    total_literature = db.query(Literature).filter(
        Literature.projects.any(id=project_id)
    ).count()
    
    processed_literature = db.query(Literature).filter(
        Literature.projects.any(id=project_id),
        Literature.is_parsed == True
    ).count()
    
    total_segments = db.query(LiteratureSegment).join(Literature).filter(
        Literature.projects.any(id=project_id)
    ).count()
    
    # 按年份统计
    year_stats = db.execute("""
        SELECT publication_year, COUNT(*) as count
        FROM literature l
        JOIN project_literature_associations pla ON l.id = pla.literature_id
        WHERE pla.project_id = :project_id AND l.publication_year IS NOT NULL
        GROUP BY publication_year
        ORDER BY publication_year DESC
    """, {"project_id": project_id}).fetchall()
    
    # 按期刊统计
    journal_stats = db.execute("""
        SELECT journal, COUNT(*) as count
        FROM literature l
        JOIN project_literature_associations pla ON l.id = pla.literature_id
        WHERE pla.project_id = :project_id AND l.journal IS NOT NULL
        GROUP BY journal
        ORDER BY count DESC
        LIMIT 10
    """, {"project_id": project_id}).fetchall()
    
    return {
        "total_literature": total_literature,
        "processed_literature": processed_literature,
        "processing_progress": (processed_literature / total_literature * 100) if total_literature > 0 else 0,
        "total_segments": total_segments,
        "year_distribution": [{"year": row[0], "count": row[1]} for row in year_stats],
        "top_journals": [{"journal": row[0], "count": row[1]} for row in journal_stats]
    }