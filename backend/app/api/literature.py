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
from app.core.exceptions import ErrorFactory, handle_exceptions, ErrorCode
from app.models.user import User
from app.models.project import Project
from app.models.literature import Literature, LiteratureSegment
from app.models.task import Task
from app.services.literature_collector import EnhancedLiteratureCollector
from app.services.pdf_processor import PDFProcessor
from app.services.ai_service import AIService
from app.services.literature_reliability_service import LiteratureReliabilityService
from app.schemas.literature_schemas import (
    LiteratureCreateRequest, LiteratureUpdateRequest, LiteratureResponse,
    LiteratureListResponse, LiteratureSearchRequest, LiteratureSearchResponse,
    LiteratureCollectionRequest, LiteratureCollectionResponse,
    LiteratureStatisticsResponse
)

router = APIRouter()

# 使用统一的Schema定义，删除重复定义

@router.post("/collect", response_model=LiteratureCollectionResponse)
@handle_exceptions(ErrorCode.EXTERNAL_API_ERROR)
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


# 新增的可靠性相关Schema
class LiteratureReliabilityRequest(BaseModel):
    project_id: int

class LiteratureReliabilityResponse(BaseModel):
    success: bool
    total_processed: int
    reliability_distribution: Dict[str, int]
    avg_reliability_score: float
    top_reliable_literature: List[Dict]

class LiteratureReliabilitySortRequest(BaseModel):
    project_id: int
    prioritize_high_reliability: bool = True
    limit: Optional[int] = 50

class LiteratureReliabilitySortResponse(BaseModel):
    success: bool
    sorted_literature: List[Dict]
    reliability_stats: Dict


@router.post("/evaluate-reliability", response_model=LiteratureReliabilityResponse)
@handle_exceptions(ErrorCode.INTERNAL_ERROR)
async def evaluate_literature_reliability(
    request: LiteratureReliabilityRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """评估项目文献的可靠性"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == request.project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 获取项目文献
    literature_list = db.query(Literature).filter(
        Literature.projects.any(id=request.project_id)
    ).all()
    
    if not literature_list:
        raise HTTPException(status_code=404, detail="项目中没有文献")
    
    # 初始化可靠性服务
    reliability_service = LiteratureReliabilityService(db)
    
    # 批量评估可靠性
    result = await reliability_service.batch_evaluate_literature_reliability(literature_list)
    
    if not result["success"]:
        raise HTTPException(status_code=500, detail=f"可靠性评估失败: {result.get('error')}")
    
    # 统计可靠性分布
    reliability_distribution = {"high": 0, "medium": 0, "low": 0, "unknown": 0}
    total_reliability = 0
    
    for lit in literature_list:
        reliability_level = lit.source_reliability or "unknown"
        reliability_distribution[reliability_level] += 1
        total_reliability += lit.reliability_score or 0.5
    
    avg_reliability = total_reliability / len(literature_list)
    
    # 获取可靠性最高的文献
    top_reliable = sorted(
        literature_list, 
        key=lambda x: x.reliability_score or 0.0, 
        reverse=True
    )[:10]
    
    top_reliable_literature = []
    for lit in top_reliable:
        top_reliable_literature.append({
            "id": lit.id,
            "title": lit.title[:100],
            "journal": lit.journal,
            "impact_factor": lit.impact_factor,
            "reliability_score": lit.reliability_score,
            "source_reliability": lit.source_reliability,
            "citation_count": lit.citation_count
        })
    
    return {
        "success": True,
        "total_processed": result["total_processed"],
        "reliability_distribution": reliability_distribution,
        "avg_reliability_score": avg_reliability,
        "top_reliable_literature": top_reliable_literature
    }


@router.post("/sort-by-reliability", response_model=LiteratureReliabilitySortResponse)
@handle_exceptions(ErrorCode.INTERNAL_ERROR)
async def sort_literature_by_reliability(
    request: LiteratureReliabilitySortRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """按可靠性排序文献"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == request.project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 获取项目文献
    literature_list = db.query(Literature).filter(
        Literature.projects.any(id=request.project_id)
    ).all()
    
    if not literature_list:
        raise HTTPException(status_code=404, detail="项目中没有文献")
    
    # 初始化可靠性服务
    reliability_service = LiteratureReliabilityService(db)
    
    # 排序文献
    sorted_literature = reliability_service.sort_literature_by_reliability(
        literature_list, 
        prioritize_high_reliability=request.prioritize_high_reliability
    )
    
    # 限制返回数量
    if request.limit:
        sorted_literature = sorted_literature[:request.limit]
    
    # 构建返回数据
    sorted_literature_data = []
    for lit in sorted_literature:
        sorted_literature_data.append({
            "id": lit.id,
            "title": lit.title,
            "authors": lit.authors,
            "journal": lit.journal,
            "publication_year": lit.publication_year,
            "impact_factor": lit.impact_factor,
            "citation_count": lit.citation_count,
            "reliability_score": lit.reliability_score,
            "source_reliability": lit.source_reliability,
            "doi": lit.doi
        })
    
    # 计算可靠性统计
    reliability_scores = [lit.reliability_score or 0.5 for lit in sorted_literature]
    reliability_stats = {
        "avg_reliability": sum(reliability_scores) / len(reliability_scores),
        "max_reliability": max(reliability_scores),
        "min_reliability": min(reliability_scores),
        "high_reliability_count": len([s for s in reliability_scores if s >= 0.8]),
        "medium_reliability_count": len([s for s in reliability_scores if 0.5 <= s < 0.8]),
        "low_reliability_count": len([s for s in reliability_scores if s < 0.5])
    }
    
    return {
        "success": True,
        "sorted_literature": sorted_literature_data,
        "reliability_stats": reliability_stats
    }