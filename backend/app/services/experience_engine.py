"""
经验增强引擎 - 核心算法实现
"""

import asyncio
from typing import List, Dict, Optional, Tuple
from loguru import logger
from sqlalchemy.orm import Session

from app.core.config import settings
from app.services.ai_service import AIService
from app.models.experience import ExperienceBook, MainExperience
from app.models.literature import LiteratureSegment, Literature
from app.models.task import Task, TaskProgress

class ExperienceEngine:
    """经验增强引擎"""
    
    def __init__(self, db: Session):
        self.db = db
        self.ai_service = AIService()
        
    async def run_experience_enhancement(
        self, 
        project_id: int,
        research_question: str,
        literature_segments: List[LiteratureSegment],
        task_id: Optional[int] = None
    ) -> Dict:
        """
        运行经验增强流程
        
        Args:
            project_id: 项目ID
            research_question: 研究问题
            literature_segments: 文献段落列表
            task_id: 任务ID（用于进度更新）
            
        Returns:
            经验增强结果
        """
        try:
            logger.info(f"开始经验增强流程，项目ID: {project_id}")
            
            # 初始化变量
            current_experience = None
            iteration_round = 1
            consecutive_low_gain_rounds = 0
            total_literature_count = len(literature_segments)
            batch_size = 4  # 每轮4篇文献
            
            # 更新任务进度
            if task_id:
                await self._update_task_progress(
                    task_id, "开始经验增强", 5.0, 
                    {"total_literature": total_literature_count, "batch_size": batch_size}
                )
            
            # 分批处理文献
            for batch_start in range(0, total_literature_count, batch_size):
                batch_end = min(batch_start + batch_size, total_literature_count)
                current_batch = literature_segments[batch_start:batch_end]
                
                logger.info(f"处理第{iteration_round}轮，文献 {batch_start+1}-{batch_end}")
                
                # 准备当前批次的文献内容
                batch_contents = []
                for segment in current_batch:
                    batch_contents.append({
                        "structured_content": segment.structured_data or {},
                        "content": segment.content,
                        "segment_type": segment.segment_type
                    })
                
                # 生成经验书
                experience_result = await self.ai_service.generate_experience_book(
                    research_question, batch_contents, current_experience
                )
                
                if not experience_result["success"]:
                    logger.error(f"第{iteration_round}轮经验生成失败")
                    continue
                
                # 更新经验内容
                new_experience = experience_result["experience_content"]
                information_gain = experience_result["information_gain"]
                
                # 保存经验书版本
                experience_book = ExperienceBook(
                    project_id=project_id,
                    title=f"经验书 - 第{iteration_round}轮",
                    research_question=research_question,
                    iteration_round=iteration_round,
                    total_literature_count=total_literature_count,
                    current_batch_count=len(current_batch),
                    content=new_experience,
                    information_gain=information_gain,
                    status="completed" if batch_end >= total_literature_count else "generating"
                )
                
                self.db.add(experience_book)
                self.db.commit()
                
                # 检查停止条件
                if information_gain < settings.stop_threshold:
                    consecutive_low_gain_rounds += 1
                    logger.info(f"信息增益较低: {information_gain:.3f}, 连续低增益轮次: {consecutive_low_gain_rounds}")
                else:
                    consecutive_low_gain_rounds = 0
                
                # 动态停止机制
                if consecutive_low_gain_rounds >= settings.consecutive_low_rounds:
                    logger.info("触发动态停止机制，结束迭代")
                    experience_book.is_final = True
                    self.db.commit()
                    break
                
                # 更新进度
                progress = min(95.0, (batch_end / total_literature_count) * 90 + 5)
                if task_id:
                    await self._update_task_progress(
                        task_id, f"完成第{iteration_round}轮迭代", progress,
                        {
                            "iteration_round": iteration_round,
                            "information_gain": information_gain,
                            "processed_literature": batch_end
                        }
                    )
                
                current_experience = new_experience
                iteration_round += 1
                
                # 避免无限迭代
                if iteration_round > settings.max_iteration_rounds:
                    logger.warning("达到最大迭代轮次，强制停止")
                    break
            
            # 标记最终版本
            if current_experience:
                final_book = self.db.query(ExperienceBook).filter(
                    ExperienceBook.project_id == project_id,
                    ExperienceBook.iteration_round == iteration_round - 1
                ).first()
                
                if final_book:
                    final_book.is_final = True
                    self.db.commit()
            
            # 完成任务
            if task_id:
                await self._update_task_progress(
                    task_id, "经验增强完成", 100.0,
                    {
                        "final_round": iteration_round - 1,
                        "total_literature_processed": total_literature_count,
                        "final_experience_id": final_book.id if final_book else None
                    }
                )
            
            return {
                "success": True,
                "final_experience": current_experience,
                "total_rounds": iteration_round - 1,
                "final_experience_id": final_book.id if final_book else None,
                "metadata": {
                    "total_literature": total_literature_count,
                    "stopped_reason": "dynamic_stop" if consecutive_low_gain_rounds >= settings.consecutive_low_rounds else "completed"
                }
            }
            
        except Exception as e:
            logger.error(f"经验增强流程失败: {e}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def generate_main_experience_for_project(
        self,
        project_id: int,
        research_domain: str,
        task_id: Optional[int] = None
    ) -> Dict:
        """为项目生成主经验"""
        try:
            logger.info(f"开始生成项目主经验，项目ID: {project_id}")
            
            # 获取项目所有文献段落
            literature_segments = self.db.query(LiteratureSegment).join(
                LiteratureSegment.literature
            ).filter(
                LiteratureSegment.literature.has(
                    Literature.projects.any(id=project_id)
                )
            ).all()
            
            if not literature_segments:
                return {
                    "success": False,
                    "error": "项目中没有可用的文献段落"
                }
            
            # 更新进度
            if task_id:
                await self._update_task_progress(
                    task_id, "准备文献内容", 10.0,
                    {"literature_segments": len(literature_segments)}
                )
            
            # 准备文献内容
            literature_contents = []
            for segment in literature_segments:
                literature_contents.append({
                    "structured_content": segment.structured_data or {},
                    "content": segment.content,
                    "segment_type": segment.segment_type
                })
            
            # 生成主经验
            if task_id:
                await self._update_task_progress(task_id, "生成主经验", 50.0, {})
            
            main_exp_result = await self.ai_service.generate_main_experience(
                research_domain, literature_contents
            )
            
            if not main_exp_result["success"]:
                return main_exp_result
            
            # 保存主经验
            main_experience = MainExperience(
                project_id=project_id,
                title=f"{research_domain} - 主经验",
                research_domain=research_domain,
                coverage_scope=main_exp_result.get("coverage_scope", []),
                content=main_exp_result["main_experience"],
                source_literature_count=len(literature_contents),
                completeness_score=0.9,  # 基于全量文献生成，完整性较高
                accuracy_score=0.85,
                usefulness_score=0.9
            )
            
            self.db.add(main_experience)
            self.db.commit()
            
            # 完成进度
            if task_id:
                await self._update_task_progress(
                    task_id, "主经验生成完成", 100.0,
                    {"main_experience_id": main_experience.id}
                )
            
            return {
                "success": True,
                "main_experience": main_exp_result["main_experience"],
                "main_experience_id": main_experience.id,
                "coverage_scope": main_exp_result.get("coverage_scope", []),
                "metadata": main_exp_result.get("metadata", {})
            }
            
        except Exception as e:
            logger.error(f"主经验生成失败: {e}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def _update_task_progress(
        self,
        task_id: int,
        step_name: str,
        progress: float,
        step_result: Dict = None
    ):
        """更新任务进度"""
        try:
            # 更新任务表
            task = self.db.query(Task).filter(Task.id == task_id).first()
            if task:
                task.progress_percentage = progress
                task.current_step = step_name
                
                # 创建进度日志
                progress_log = TaskProgress(
                    task_id=task_id,
                    step_name=step_name,
                    progress_percentage=progress,
                    step_result=step_result or {}
                )
                
                self.db.add(progress_log)
                self.db.commit()
                
        except Exception as e:
            logger.error(f"更新任务进度失败: {e}")
    
    async def check_experience_relevance(
        self,
        question: str,
        main_experience: str
    ) -> float:
        """检查问题与主经验的相关性"""
        try:
            prompt = f"""
请评估以下研究问题与主经验内容的相关性。

研究问题：{question}

主经验内容（摘要）：
{main_experience[:1000]}

请以0-1之间的数值评估相关性，其中：
- 0.8-1.0: 高度相关，主经验可直接回答
- 0.5-0.8: 中度相关，主经验可部分回答
- 0.2-0.5: 低度相关，需要额外文献支持
- 0-0.2: 基本无关，需要重新收集文献

请只返回数值，如：0.75
"""
            
            response = await self.ai_service.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1,
                max_tokens=50
            )
            
            relevance_text = response.choices[0].message.content.strip()
            relevance_score = float(relevance_text)
            
            return max(0.0, min(1.0, relevance_score))
            
        except Exception as e:
            logger.error(f"相关性检查失败: {e}")
            return 0.5  # 默认中等相关性