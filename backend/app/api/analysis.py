"""
分析和问答API路由
"""

from typing import List, Optional, Dict
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.user import User
from app.models.project import Project
from app.models.experience import ExperienceBook, MainExperience
from app.models.literature import LiteratureSegment
from app.models.task import Task
from app.services.ai_service import AIService
from app.services.experience_engine import EnhancedExperienceEngine
from app.services.rag_service import RAGService
from app.core.config import settings
from loguru import logger
import json

router = APIRouter()

class QuestionRequest(BaseModel):
    project_id: int
    question: str
    use_main_experience: bool = True

class QuestionResponse(BaseModel):
    answer: str
    confidence: float
    sources_used: Dict
    suggestions: List[str] = []

class ExperienceGenerationRequest(BaseModel):
    project_id: int
    research_question: str

class IdeaGenerationRequest(BaseModel):
    project_id: int
    research_context: Optional[str] = None

class IdeaResponse(BaseModel):
    ideas: List[Dict]
    research_gaps: List[str]
    innovation_opportunities: List[str]

@router.post("/ask-question", response_model=QuestionResponse)
async def ask_research_question(
    request: QuestionRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """回答研究问题"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == request.project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    ai_service = AIService()
    experience_engine = EnhancedExperienceEngine(db)
    
    try:
        if request.use_main_experience:
            # 使用主经验回答
            main_experience = db.query(MainExperience).filter(
                MainExperience.project_id == request.project_id,
                MainExperience.is_current == True
            ).first()
            
            if main_experience:
                # 检查问题与主经验的相关性
                relevance = await experience_engine.check_experience_relevance(
                    request.question, main_experience.content
                )
                
                if relevance >= 0.5:  # 中等相关性以上直接使用主经验
                    # 获取相关文献段落作为补充
                    rag_service = RAGService(db)
                    relevant_segments = await rag_service.search_relevant_segments(
                        request.question, request.project_id, top_k=3
                    )
                    
                    answer_result = await ai_service.answer_research_question(
                        request.question,
                        main_experience.content,
                        relevant_segments
                    )
                    
                    if answer_result["success"]:
                        # 更新主经验使用统计
                        main_experience.usage_count += 1
                        db.commit()
                        
                        return QuestionResponse(
                            answer=answer_result["answer"],
                            confidence=answer_result["confidence"],
                            sources_used=answer_result["sources_used"],
                            suggestions=await self._generate_follow_up_suggestions(
                                request.question, answer_result["answer"]
                            )
                        )
        
        # 主经验不可用或相关性低，使用RAG检索
        rag_service = RAGService(db)
        
        # 搜索相关文献段落
        relevant_segments = await rag_service.search_relevant_segments(
            request.question, request.project_id, top_k=10
        )
        
        if not relevant_segments:
            raise HTTPException(
                status_code=404, 
                detail="未找到相关文献内容，建议扩充文献库或调整关键词"
            )
        
        # 基于检索结果生成答案
        context_content = "\n\n".join([
            f"文献段落{i+1}: {segment['content']}" 
            for i, segment in enumerate(relevant_segments)
        ])
        
        answer_prompt = f"""
基于以下文献段落内容，回答研究问题：

研究问题：{request.question}

相关文献内容：
{context_content}

请提供：
1. 直接回答问题的解决方案
2. 具体的实验参数建议
3. 操作要点和注意事项
4. 可能的创新点或改进方向

请确保回答具有实用性和可操作性。
"""
        
        response = await ai_service.client.chat.completions.create(
            model=settings.openai_model,
            messages=[{"role": "user", "content": answer_prompt}],
            temperature=0.3,
            max_tokens=2000
        )
        
        answer = response.choices[0].message.content
        
        return QuestionResponse(
            answer=answer,
            confidence=0.75,  # RAG回答置信度中等
            sources_used={
                "main_experience": False,
                "literature_segments": len(relevant_segments),
                "rag_search": True
            },
            suggestions=await self._generate_follow_up_suggestions(request.question, answer)
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"问题回答失败: {str(e)}")

@router.post("/generate-experience")
async def start_experience_generation(
    request: ExperienceGenerationRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """启动经验生成任务"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == request.project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 检查是否有足够的文献段落
    segment_count = db.query(LiteratureSegment).join(Literature).filter(
        Literature.projects.any(id=request.project_id)
    ).count()
    
    if segment_count < 10:
        raise HTTPException(
            status_code=400, 
            detail="文献段落数量不足，建议先采集更多文献"
        )
    
    # 创建经验生成任务
    task = Task(
        project_id=request.project_id,
        task_type="experience_generation",
        title="经验增强生成",
        description=f"基于 {segment_count} 个文献段落生成经验书",
        config={"research_question": request.research_question},
        status="pending",
        estimated_duration=segment_count * 5  # 每个段落预估5秒
    )
    
    db.add(task)
    db.commit()
    db.refresh(task)
    
    # 启动后台任务
    from app.tasks.literature_tasks import start_experience_generation_task
    background_tasks.add_task(
        start_experience_generation_task,
        task.id,
        request.research_question
    )
    
    return {
        "task_id": task.id,
        "message": "经验生成任务已启动",
        "estimated_duration": task.estimated_duration
    }

@router.post("/generate-main-experience")
async def start_main_experience_generation(
    project_id: int,
    research_domain: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """启动主经验生成任务"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 创建主经验生成任务
    task = Task(
        project_id=project_id,
        task_type="main_experience_update",
        title="主经验生成",
        description=f"为 {research_domain} 生成通用主经验",
        config={"research_domain": research_domain},
        status="pending",
        estimated_duration=600  # 预估10分钟
    )
    
    db.add(task)
    db.commit()
    db.refresh(task)
    
    # 启动后台任务
    async def generate_main_experience_task(task_id: int, research_domain: str):
        db_session = SessionLocal()
        try:
            experience_engine = ExperienceEngine(db_session)
            result = await experience_engine.generate_main_experience_for_project(
                project_id, research_domain, task_id
            )
            
            task = db_session.query(Task).filter(Task.id == task_id).first()
            if task:
                if result["success"]:
                    task.status = "completed"
                    task.result = result
                else:
                    task.status = "failed"
                    task.error_message = result.get("error", "主经验生成失败")
                db_session.commit()
                
        except Exception as e:
            task = db_session.query(Task).filter(Task.id == task_id).first()
            if task:
                task.status = "failed"
                task.error_message = str(e)
                db_session.commit()
        finally:
            db_session.close()
    
    background_tasks.add_task(generate_main_experience_task, task.id, research_domain)
    
    return {
        "task_id": task.id,
        "message": "主经验生成任务已启动"
    }

@router.post("/generate-ideas", response_model=IdeaResponse)
async def generate_research_ideas(
    request: IdeaGenerationRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """生成科研创新想法"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == request.project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    try:
        # 获取主经验
        main_experience = db.query(MainExperience).filter(
            MainExperience.project_id == request.project_id,
            MainExperience.is_current == True
        ).first()
        
        if not main_experience:
            raise HTTPException(
                status_code=400, 
                detail="请先生成主经验后再进行创新想法生成"
            )
        
        # 使用RAG检索相关内容
        rag_service = RAGService(db)
        research_context = request.research_context or project.research_direction or ""
        
        # 搜索相关文献段落
        relevant_segments = await rag_service.search_relevant_segments(
            research_context, request.project_id, top_k=15
        )
        
        # 构建创新想法生成提示词
        segments_text = "\n".join([
            f"段落{i+1}: {segment['content'][:300]}"
            for i, segment in enumerate(relevant_segments[:10])
        ])
        
        idea_prompt = f"""
作为科研创新专家，基于以下主经验和文献内容，为研究领域生成创新想法和研究方向。

研究领域：{project.research_direction}
研究背景：{research_context}

主经验内容：
{main_experience.content[:2000]}

相关文献段落：
{segments_text}

请生成：
1. 5个具体的研究创新想法
2. 识别的研究空白和缺口
3. 跨方法结合的创新机会

请以JSON格式返回：
{{
    "ideas": [
        {{
            "title": "想法标题",
            "description": "详细描述",
            "novelty": "创新点",
            "feasibility": "可行性分析",
            "potential_impact": "潜在影响"
        }}
    ],
    "research_gaps": ["研究空白1", "研究空白2"],
    "innovation_opportunities": ["创新机会1", "创新机会2"]
}}
"""
        
        ai_service = AIService()
        response = await ai_service.client.chat.completions.create(
            model=settings.openai_model,
            messages=[{"role": "user", "content": idea_prompt}],
            temperature=0.7,  # 较高温度增加创新性
            max_tokens=3000
        )
        
        result = json.loads(response.choices[0].message.content)
        
        return IdeaResponse(
            ideas=result.get("ideas", []),
            research_gaps=result.get("research_gaps", []),
            innovation_opportunities=result.get("innovation_opportunities", [])
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创新想法生成失败: {str(e)}")

@router.get("/project/{project_id}/experience-books")
async def get_experience_books(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取项目的经验书列表"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 获取经验书
    experience_books = db.query(ExperienceBook).filter(
        ExperienceBook.project_id == project_id
    ).order_by(ExperienceBook.iteration_round.desc()).all()
    
    books_list = []
    for book in experience_books:
        books_list.append({
            "id": book.id,
            "title": book.title,
            "iteration_round": book.iteration_round,
            "research_question": book.research_question,
            "content_preview": book.content[:200] + "..." if len(book.content) > 200 else book.content,
            "information_gain": book.information_gain,
            "is_final": book.is_final,
            "status": book.status,
            "created_at": book.created_at.isoformat()
        })
    
    return {"experience_books": books_list}

@router.get("/experience-book/{book_id}")
async def get_experience_book_detail(
    book_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取经验书详细内容"""
    
    experience_book = db.query(ExperienceBook).filter(
        ExperienceBook.id == book_id
    ).first()
    
    if not experience_book:
        raise HTTPException(status_code=404, detail="经验书不存在")
    
    # 验证访问权限
    project = db.query(Project).filter(
        Project.id == experience_book.project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=403, detail="无权限访问")
    
    return {
        "id": experience_book.id,
        "title": experience_book.title,
        "research_question": experience_book.research_question,
        "iteration_round": experience_book.iteration_round,
        "content": experience_book.content,
        "summary": experience_book.summary,
        "key_insights": experience_book.key_insights,
        "information_gain": experience_book.information_gain,
        "is_final": experience_book.is_final,
        "status": experience_book.status,
        "created_at": experience_book.created_at.isoformat()
    }

@router.get("/project/{project_id}/main-experience")
async def get_main_experience(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取项目主经验"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 获取当前主经验
    main_experience = db.query(MainExperience).filter(
        MainExperience.project_id == project_id,
        MainExperience.is_current == True
    ).first()
    
    if not main_experience:
        return {"main_experience": None, "message": "主经验尚未生成"}
    
    return {
        "id": main_experience.id,
        "title": main_experience.title,
        "research_domain": main_experience.research_domain,
        "content": main_experience.content,
        "coverage_scope": main_experience.coverage_scope,
        "source_literature_count": main_experience.source_literature_count,
        "usage_count": main_experience.usage_count,
        "quality_scores": {
            "completeness": main_experience.completeness_score,
            "accuracy": main_experience.accuracy_score,
            "usefulness": main_experience.usefulness_score
        },
        "version": main_experience.version,
        "created_at": main_experience.created_at.isoformat(),
        "updated_at": main_experience.updated_at.isoformat()
    }

async def _generate_follow_up_suggestions(question: str, answer: str) -> List[str]:
    """生成后续建议问题"""
    try:
        ai_service = AIService()
        
        prompt = f"""
基于以下问答内容，生成3个相关的后续研究问题建议：

原问题：{question}
回答内容：{answer[:500]}

请生成3个具体的、有价值的后续问题，以JSON数组格式返回：
["问题1", "问题2", "问题3"]
"""
        
        response = await ai_service.client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.5,
            max_tokens=300
        )
        
        suggestions = json.loads(response.choices[0].message.content)
        return suggestions if isinstance(suggestions, list) else []
        
    except Exception as e:
        logger.error(f"生成后续建议失败: {e}")
        return []


# 新增可靠性优化的经验生成Schema
class ReliabilityOptimizedExperienceRequest(BaseModel):
    project_id: int
    research_question: str
    reliability_threshold: Optional[float] = 0.6
    enable_deviation_filtering: Optional[bool] = True

class ReliabilityOptimizedExperienceResponse(BaseModel):
    success: bool
    task_id: int
    estimated_duration: int
    reliability_stats: Dict


@router.post("/generate-experience-with-reliability", response_model=ReliabilityOptimizedExperienceResponse)
@handle_exceptions(ErrorCode.INTERNAL_ERROR)
async def start_reliability_optimized_experience_generation(
    request: ReliabilityOptimizedExperienceRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """启动基于可靠性优化的经验生成任务"""
    
    # 验证项目所有权
    project = db.query(Project).filter(
        Project.id == request.project_id,
        Project.owner_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 检查是否有足够的文献段落
    from app.models.literature import Literature
    segment_count = db.query(LiteratureSegment).join(Literature).filter(
        Literature.projects.any(id=request.project_id)
    ).count()
    
    if segment_count < 10:
        raise HTTPException(
            status_code=400, 
            detail="文献段落数量不足，建议先采集更多文献"
        )
    
    # 获取文献可靠性统计
    literature_list = db.query(Literature).filter(
        Literature.projects.any(id=request.project_id)
    ).all()
    
    reliability_stats = {
        "total_literature": len(literature_list),
        "high_reliability": len([l for l in literature_list if (l.reliability_score or 0.5) >= 0.8]),
        "medium_reliability": len([l for l in literature_list if 0.5 <= (l.reliability_score or 0.5) < 0.8]),
        "low_reliability": len([l for l in literature_list if (l.reliability_score or 0.5) < 0.5]),
        "avg_reliability": sum(l.reliability_score or 0.5 for l in literature_list) / len(literature_list) if literature_list else 0.5
    }
    
    # 创建可靠性优化的经验生成任务
    task = Task(
        project_id=request.project_id,
        task_type="reliability_optimized_experience_generation",
        title="可靠性优化经验生成",
        description=f"基于 {segment_count} 个文献段落生成经验书（优先高可靠性文献）",
        config={
            "research_question": request.research_question,
            "reliability_threshold": request.reliability_threshold,
            "enable_deviation_filtering": request.enable_deviation_filtering,
            "reliability_optimization": True
        },
        status="pending",
        estimated_duration=segment_count * 7  # 可靠性评估增加时间
    )
    
    db.add(task)
    db.commit()
    db.refresh(task)
    
    # 启动后台任务
    from app.tasks.reliability_optimized_tasks import start_reliability_optimized_experience_generation_task
    background_tasks.add_task(
        start_reliability_optimized_experience_generation_task,
        task.id,
        request.research_question,
        request.reliability_threshold,
        request.enable_deviation_filtering
    )
    
    return {
        "success": True,
        "task_id": task.id,
        "estimated_duration": task.estimated_duration,
        "reliability_stats": reliability_stats
    }