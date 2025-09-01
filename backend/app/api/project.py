"""
项目管理API路由
"""

from typing import List, Optional, Dict
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from pydantic import BaseModel
import json
import os
from pathlib import Path

from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.user import User
from app.models.project import Project
from app.models.task import Task, TaskProgress
from app.services.ai_service import AIService
from app.utils.file_handler import FileHandler
from loguru import logger

router = APIRouter()

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    research_direction: Optional[str] = None
    keywords: List[str] = []

class ProjectResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    research_direction: Optional[str]
    keywords: List[str]
    status: str
    literature_count: int
    created_at: str

class ResearchDirectionRequest(BaseModel):
    user_input: str
    conversation_history: List[Dict] = []

class ResearchDirectionResponse(BaseModel):
    suggested_direction: str
    keywords: List[str]
    research_categories: List[str]
    confidence: float
    follow_up_questions: List[str]

@router.post("/create", response_model=ProjectResponse)
async def create_project(
    project_data: ProjectCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """创建新项目"""
    
    # 检查项目名称是否重复
    existing_project = db.query(Project).filter(
        Project.name == project_data.name,
        Project.owner_id == current_user.id
    ).first()
    
    if existing_project:
        raise HTTPException(status_code=400, detail="项目名称已存在")
    
    # 创建项目
    project = Project(
        name=project_data.name,
        description=project_data.description,
        research_direction=project_data.research_direction,
        keywords=project_data.keywords,
        owner_id=current_user.id
    )
    
    db.add(project)
    db.commit()
    db.refresh(project)
    
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        research_direction=project.research_direction,
        keywords=project.keywords or [],
        status=project.status,
        literature_count=0,
        created_at=project.created_at.isoformat()
    )

@router.get("/list", response_model=List[ProjectResponse])
async def get_user_projects(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取用户项目列表"""
    
    projects = db.query(Project).filter(
        Project.owner_id == current_user.id
    ).order_by(Project.created_at.desc()).all()
    
    project_responses = []
    for project in projects:
        # 计算文献数量
        literature_count = len(project.literature)
        
        project_responses.append(ProjectResponse(
            id=project.id,
            name=project.name,
            description=project.description,
            research_direction=project.research_direction,
            keywords=project.keywords or [],
            status=project.status,
            literature_count=literature_count,
            created_at=project.created_at.isoformat()
        ))
    
    return project_responses

@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取项目详情"""
    
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        research_direction=project.research_direction,
        keywords=project.keywords or [],
        status=project.status,
        literature_count=len(project.literature),
        created_at=project.created_at.isoformat()
    )

@router.post("/determine-direction", response_model=ResearchDirectionResponse)
async def determine_research_direction(
    request: ResearchDirectionRequest,
    current_user: User = Depends(get_current_active_user)
):
    """智能确定研究方向"""
    
    ai_service = AIService()
    
    try:
        # 构建对话提示词
        conversation_context = ""
        for msg in request.conversation_history:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            conversation_context += f"{role}: {content}\n"
        
        prompt = f"""
作为科研方向分析专家，请基于用户输入和对话历史，确定具体的研究方向。

对话历史：
{conversation_context}

用户当前输入：{request.user_input}

请分析并返回：
1. 建议的具体研究方向
2. 核心关键词列表
3. 研究分类层级
4. 确定度评估
5. 需要进一步确认的问题

请以JSON格式返回：
{{
    "suggested_direction": "具体研究方向",
    "keywords": ["关键词1", "关键词2"],
    "research_categories": ["一级分类", "二级分类", "三级分类"],
    "confidence": 置信度(0-1),
    "follow_up_questions": ["确认问题1", "确认问题2"],
    "analysis": "分析过程"
}}
"""
        
        response = await ai_service.client.chat.completions.create(
            model=settings.openai_model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=1000
        )
        
        result = json.loads(response.choices[0].message.content)
        
        return ResearchDirectionResponse(
            suggested_direction=result.get("suggested_direction", ""),
            keywords=result.get("keywords", []),
            research_categories=result.get("research_categories", []),
            confidence=result.get("confidence", 0.5),
            follow_up_questions=result.get("follow_up_questions", [])
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"研究方向确定失败: {str(e)}")

@router.post("/{project_id}/upload-files")
async def upload_project_files(
    project_id: int,
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """上传项目相关文件（项目书、申请书等）"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    file_handler = FileHandler()
    ai_service = AIService()
    
    uploaded_files = []
    extracted_info = {}
    
    for file in files:
        # 保存文件
        file_path = await file_handler.save_uploaded_file(file, project_id)
        
        # 提取文件内容
        if file.filename.lower().endswith('.pdf'):
            from app.services.pdf_processor import PDFProcessor
            pdf_processor = PDFProcessor()
            
            content_result = await pdf_processor.process_pdf(file_path)
            if content_result["success"]:
                file_content = content_result["content"]["text_content"]
                
                # 使用AI分析文件内容，提取研究方向
                analysis_prompt = f"""
请分析以下项目文件内容，提取关键的研究方向信息：

文件内容：
{file_content[:3000]}

请提取：
1. 具体研究方向和目标
2. 核心关键词
3. 研究方法
4. 预期成果

请以JSON格式返回：
{{
    "research_direction": "研究方向",
    "keywords": ["关键词列表"],
    "methods": ["研究方法"],
    "objectives": ["研究目标"]
}}
"""
                
                try:
                    analysis_response = await ai_service.client.chat.completions.create(
                        model=settings.openai_model,
                        messages=[{"role": "user", "content": analysis_prompt}],
                        temperature=0.2,
                        max_tokens=1000
                    )
                    
                    analysis_result = json.loads(analysis_response.choices[0].message.content)
                    extracted_info[file.filename] = analysis_result
                    
                except Exception as e:
                    logger.error(f"文件内容分析失败: {e}")
        
        uploaded_files.append({
            "filename": file.filename,
            "file_path": file_path,
            "size": file.size
        })
    
    # 如果提取到了研究方向信息，更新项目
    if extracted_info:
        all_keywords = []
        all_directions = []
        
        for file_info in extracted_info.values():
            all_keywords.extend(file_info.get("keywords", []))
            if file_info.get("research_direction"):
                all_directions.append(file_info["research_direction"])
        
        # 更新项目信息
        if all_directions:
            project.research_direction = "; ".join(all_directions)
        if all_keywords:
            existing_keywords = project.keywords or []
            project.keywords = list(set(existing_keywords + all_keywords))
        
        db.commit()
    
    return {
        "message": "文件上传成功",
        "uploaded_files": uploaded_files,
        "extracted_info": extracted_info,
        "project_updated": bool(extracted_info)
    }

@router.get("/{project_id}/tasks")
async def get_project_tasks(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取项目任务列表"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 获取任务列表
    tasks = db.query(Task).filter(Task.project_id == project_id).order_by(Task.created_at.desc()).all()
    
    task_list = []
    for task in tasks:
        # 获取最新进度
        latest_progress = db.query(TaskProgress).filter(
            TaskProgress.task_id == task.id
        ).order_by(TaskProgress.started_at.desc()).first()
        
        task_list.append({
            "id": task.id,
            "title": task.title,
            "task_type": task.task_type,
            "status": task.status,
            "progress_percentage": task.progress_percentage,
            "current_step": task.current_step,
            "created_at": task.created_at.isoformat(),
            "latest_progress": {
                "step_name": latest_progress.step_name if latest_progress else "",
                "started_at": latest_progress.started_at.isoformat() if latest_progress else ""
            }
        })
    
    return {"tasks": task_list}