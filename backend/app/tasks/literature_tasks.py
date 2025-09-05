"""
文献处理相关的后台任务
"""

import asyncio
from typing import List
from loguru import logger
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.config import settings
from app.models.task import Task, TaskProgress
from app.models.project import Project
from app.models.literature import Literature, LiteratureSegment
from app.services.literature_collector import LiteratureCollector
from app.services.pdf_processor import PDFProcessor
from app.services.ai_service import AIService
from app.services.experience_engine import EnhancedExperienceEngine

async def start_literature_collection_task(
    task_id: int,
    keywords: List[str],
    max_count: int,
    sources: List[str]
):
    """启动文献采集任务"""
    db = SessionLocal()
    
    try:
        # 更新任务状态
        task = db.query(Task).filter(Task.id == task_id).first()
        if not task:
            logger.error(f"任务不存在: {task_id}")
            return
        
        task.status = "running"
        task.current_step = "初始化文献采集"
        db.commit()
        
        # 创建进度记录
        progress = TaskProgress(
            task_id=task_id,
            step_name="开始文献采集",
            progress_percentage=5.0,
            step_result={"keywords": keywords, "max_count": max_count}
        )
        db.add(progress)
        db.commit()
        
        # 初始化采集器
        collector = LiteratureCollector()
        ai_service = AIService()
        
        # 采集文献
        logger.info(f"开始采集文献，关键词: {keywords}")
        literature_data = await collector.collect_literature(keywords, max_count, sources)
        
        # 更新进度
        task.current_step = "文献采集完成，开始初筛"
        task.progress_percentage = 30.0
        db.commit()
        
        progress = TaskProgress(
            task_id=task_id,
            step_name="文献采集完成",
            progress_percentage=30.0,
            step_result={"collected_count": len(literature_data)}
        )
        db.add(progress)
        db.commit()
        
        # 文献初筛
        logger.info(f"开始文献初筛，总数: {len(literature_data)}")
        screened_literature = []
        
        for i, lit_data in enumerate(literature_data):
            # 使用AI进行相关性筛选
            screening_result = await ai_service.screen_literature_relevance(lit_data, keywords)
            
            if screening_result["is_relevant"]:
                lit_data["relevance_score"] = screening_result["relevance_score"]
                screened_literature.append(lit_data)
            
            # 更新进度
            if i % 50 == 0:  # 每50篇更新一次进度
                progress_pct = 30 + (i / len(literature_data)) * 40
                task.progress_percentage = progress_pct
                task.current_step = f"初筛进度: {i}/{len(literature_data)}"
                db.commit()
        
        # 保存筛选后的文献到数据库
        logger.info(f"初筛完成，保留文献: {len(screened_literature)}")
        
        task.current_step = "保存文献到数据库"
        task.progress_percentage = 80.0
        db.commit()
        
        saved_literature = []
        project = db.query(Project).filter(Project.id == task.project_id).first()
        
        for lit_data in screened_literature:
            # 检查文献是否已存在（基于DOI或标题）
            existing_lit = None
            if lit_data.get("doi"):
                existing_lit = db.query(Literature).filter(Literature.doi == lit_data["doi"]).first()
            
            if not existing_lit and lit_data.get("title"):
                existing_lit = db.query(Literature).filter(Literature.title == lit_data["title"]).first()
            
            if existing_lit:
                # 关联到项目
                if project not in existing_lit.projects:
                    existing_lit.projects.append(project)
                saved_literature.append(existing_lit)
            else:
                # 创建新文献记录
                literature = Literature(
                    title=lit_data.get("title", ""),
                    authors=lit_data.get("authors", []),
                    abstract=lit_data.get("abstract", ""),
                    journal=lit_data.get("journal"),
                    publication_year=lit_data.get("publication_year"),
                    citation_count=lit_data.get("citation_count", 0),
                    doi=lit_data.get("doi"),
                    source_platform=lit_data.get("source_platform"),
                    source_url=lit_data.get("source_url"),
                    pdf_url=lit_data.get("pdf_url"),
                    quality_score=lit_data.get("quality_score", 0.0)
                )
                
                db.add(literature)
                db.flush()  # 获取ID
                
                # 关联到项目
                literature.projects.append(project)
                saved_literature.append(literature)
        
        db.commit()
        
        # 完成任务
        task.status = "completed"
        task.progress_percentage = 100.0
        task.current_step = "文献采集完成"
        task.result = {
            "total_collected": len(literature_data),
            "after_screening": len(screened_literature),
            "saved_to_db": len(saved_literature)
        }
        db.commit()
        
        # 最终进度记录
        progress = TaskProgress(
            task_id=task_id,
            step_name="文献采集任务完成",
            progress_percentage=100.0,
            step_result=task.result
        )
        db.add(progress)
        db.commit()
        
        logger.info(f"文献采集任务完成，任务ID: {task_id}")
        
    except Exception as e:
        logger.error(f"文献采集任务失败: {e}")
        
        # 更新任务失败状态
        task = db.query(Task).filter(Task.id == task_id).first()
        if task:
            task.status = "failed"
            task.error_message = str(e)
            db.commit()
        
    finally:
        db.close()

async def start_literature_processing_task(task_id: int):
    """启动文献处理任务"""
    db = SessionLocal()
    
    try:
        task = db.query(Task).filter(Task.id == task_id).first()
        if not task:
            return
        
        task.status = "running"
        task.current_step = "初始化文献处理"
        db.commit()
        
        # 获取项目和未处理文献
        project = db.query(Project).filter(Project.id == task.project_id).first()
        unprocessed_literature = db.query(Literature).filter(
            Literature.projects.any(id=task.project_id),
            Literature.is_parsed == False
        ).all()
        
        if not unprocessed_literature:
            task.status = "completed"
            task.error_message = "没有需要处理的文献"
            db.commit()
            return
        
        # 生成结构化模板
        ai_service = AIService()
        
        # 准备样本文献数据
        sample_literature = []
        for lit in unprocessed_literature[:5]:
            sample_literature.append({
                "title": lit.title,
                "abstract": lit.abstract or "",
                "authors": lit.authors or []
            })
        
        # 生成模板
        template_result = await ai_service.generate_structure_template(
            project.research_direction or "通用科研", 
            sample_literature
        )
        
        if template_result["success"]:
            project.structure_template = template_result["template"]
            db.commit()
        
        # 处理每篇文献
        pdf_processor = PDFProcessor()
        processed_count = 0
        
        for i, literature in enumerate(unprocessed_literature):
            try:
                logger.info(f"处理文献: {literature.title[:50]}...")
                
                # 如果有PDF，先处理PDF
                if literature.pdf_url or literature.file_path:
                    # 这里应该下载PDF并处理，简化实现
                    # 实际项目中需要实现PDF下载逻辑
                    pass
                
                # 基于摘要和标题生成结构化内容
                text_content = f"标题: {literature.title}\n\n摘要: {literature.abstract or ''}"
                
                if project.structure_template:
                    extraction_result = await pdf_processor.extract_text_segments(
                        {"text_content": text_content},
                        project.structure_template
                    )
                    
                    # 保存文献段落
                    for segment_data in extraction_result:
                        segment = LiteratureSegment(
                            literature_id=literature.id,
                            segment_type=segment_data.get("segment_type", "general"),
                            content=segment_data.get("content", ""),
                            page_number=segment_data.get("page_number", 1),
                            extraction_confidence=segment_data.get("confidence", 0.5),
                            structured_data={"source": "abstract_title"}
                        )
                        db.add(segment)
                
                # 标记文献已处理
                literature.is_parsed = True
                literature.parsing_status = "completed"
                processed_count += 1
                
                # 更新进度
                progress_pct = 20 + (processed_count / len(unprocessed_literature)) * 70
                task.progress_percentage = progress_pct
                task.current_step = f"已处理 {processed_count}/{len(unprocessed_literature)} 篇文献"
                
                if i % 10 == 0:  # 每10篇提交一次
                    db.commit()
                
            except Exception as e:
                logger.error(f"处理文献失败: {literature.title[:50]} - {e}")
                literature.parsing_status = "failed"
        
        db.commit()
        
        # 完成任务
        task.status = "completed"
        task.progress_percentage = 100.0
        task.current_step = "文献处理完成"
        task.result = {"processed_count": processed_count}
        db.commit()
        
        logger.info(f"文献处理任务完成，处理了 {processed_count} 篇文献")
        
    except Exception as e:
        logger.error(f"文献处理任务失败: {e}")
        
        task = db.query(Task).filter(Task.id == task_id).first()
        if task:
            task.status = "failed"
            task.error_message = str(e)
            db.commit()
    
    finally:
        db.close()

async def start_experience_generation_task(task_id: int, research_question: str):
    """启动经验生成任务"""
    db = SessionLocal()
    
    try:
        task = db.query(Task).filter(Task.id == task_id).first()
        if not task:
            return
        
        task.status = "running"
        task.current_step = "准备经验生成"
        db.commit()
        
        # 获取项目文献段落
        literature_segments = db.query(LiteratureSegment).join(Literature).filter(
            Literature.projects.any(id=task.project_id)
        ).all()
        
        if not literature_segments:
            task.status = "failed"
            task.error_message = "没有可用的文献段落"
            db.commit()
            return
        
        # 启动经验增强引擎
        experience_engine = ExperienceEngine(db)
        
        result = await experience_engine.run_experience_enhancement(
            task.project_id,
            research_question,
            literature_segments,
            task_id
        )
        
        if result["success"]:
            task.status = "completed"
            task.result = result
        else:
            task.status = "failed"
            task.error_message = result.get("error", "经验生成失败")
        
        db.commit()
        
    except Exception as e:
        logger.error(f"经验生成任务失败: {e}")
        
        task = db.query(Task).filter(Task.id == task_id).first()
        if task:
            task.status = "failed"
            task.error_message = str(e)
            db.commit()
    
    finally:
        db.close()