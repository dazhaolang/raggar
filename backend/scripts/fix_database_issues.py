#!/usr/bin/env python3
"""
数据库问题修复脚本
修复发现的所有数据不一致和关系问题
"""

import asyncio
import sys
import os
from pathlib import Path

# 添加项目根目录到Python路径
sys.path.append(str(Path(__file__).parent.parent))

from sqlalchemy import text
from loguru import logger
from datetime import datetime

from app.core.database import SessionLocal, engine
from app.core.database_validator import db_validator
from app.models.user import User, UserMembership, MembershipType
from app.models.project import Project
from app.models.literature import Literature
from app.models.task import Task

class DatabaseFixer:
    """数据库修复器"""
    
    def __init__(self):
        self.fix_log = []
        self.errors = []
    
    async def run_comprehensive_fix(self) -> dict:
        """运行全面的数据库修复"""
        
        logger.info("🔧 开始数据库修复流程...")
        
        fix_report = {
            'started_at': datetime.now().isoformat(),
            'fixes_applied': [],
            'errors': [],
            'summary': {}
        }
        
        try:
            # 1. 运行数据库验证
            logger.info("📋 运行数据库验证...")
            validation_report = await db_validator.validate_all_models()
            
            if validation_report['errors']:
                logger.warning(f"发现 {len(validation_report['errors'])} 个数据库问题")
                
                # 2. 修复外键约束问题
                await self._fix_foreign_key_issues(fix_report)
                
                # 3. 修复数据一致性问题
                await self._fix_data_consistency_issues(fix_report)
                
                # 4. 清理孤立数据
                await self._cleanup_orphaned_data(fix_report)
                
                # 5. 修复索引问题
                await self._fix_index_issues(fix_report)
                
                # 6. 更新统计数据
                await self._update_statistics(fix_report)
            else:
                logger.info("✅ 数据库状态良好，无需修复")
            
            # 7. 创建缺失的索引
            await self._create_missing_indexes(fix_report)
            
            # 8. 优化表结构
            await self._optimize_table_structure(fix_report)
            
            fix_report['completed_at'] = datetime.now().isoformat()
            fix_report['success'] = len(fix_report['errors']) == 0
            
            # 生成修复摘要
            fix_report['summary'] = {
                'total_fixes': len(fix_report['fixes_applied']),
                'critical_fixes': len([f for f in fix_report['fixes_applied'] if f.get('priority') == 'critical']),
                'errors_encountered': len(fix_report['errors']),
                'duration_seconds': (
                    datetime.fromisoformat(fix_report['completed_at']) - 
                    datetime.fromisoformat(fix_report['started_at'])
                ).total_seconds()
            }
            
            logger.info(f"🎉 数据库修复完成! 应用了 {fix_report['summary']['total_fixes']} 个修复")
            
        except Exception as e:
            logger.error(f"数据库修复失败: {e}")
            fix_report['errors'].append({
                'type': 'fix_process_error',
                'error': str(e),
                'severity': 'critical'
            })
        
        return fix_report
    
    async def _fix_foreign_key_issues(self, report: dict):
        """修复外键约束问题"""
        
        logger.info("🔗 修复外键约束问题...")
        
        with SessionLocal() as db:
            try:
                # 修复缺少会员信息的用户
                users_without_membership = db.execute(text("""
                    SELECT u.id, u.username 
                    FROM users u 
                    LEFT JOIN user_memberships um ON u.id = um.user_id 
                    WHERE um.user_id IS NULL
                """)).fetchall()
                
                for user_row in users_without_membership:
                    user_id, username = user_row
                    membership = UserMembership(
                        user_id=user_id,
                        membership_type=MembershipType.FREE
                    )
                    db.add(membership)
                    logger.info(f"为用户 {username} 创建会员信息")
                
                if users_without_membership:
                    db.commit()
                    report['fixes_applied'].append({
                        'type': 'create_missing_memberships',
                        'count': len(users_without_membership),
                        'priority': 'critical',
                        'message': f'为 {len(users_without_membership)} 个用户创建了会员信息'
                    })
                
                # 删除孤立的会员记录
                orphaned_memberships = db.execute(text("""
                    DELETE FROM user_memberships 
                    WHERE user_id NOT IN (SELECT id FROM users)
                    RETURNING id
                """)).fetchall()
                
                if orphaned_memberships:
                    report['fixes_applied'].append({
                        'type': 'cleanup_orphaned_memberships',
                        'count': len(orphaned_memberships),
                        'priority': 'high',
                        'message': f'清理了 {len(orphaned_memberships)} 条孤立的会员记录'
                    })
                
                # 修复项目所有者关系
                orphaned_projects = db.execute(text("""
                    SELECT p.id, p.name 
                    FROM projects p 
                    LEFT JOIN users u ON p.owner_id = u.id 
                    WHERE u.id IS NULL
                """)).fetchall()
                
                if orphaned_projects:
                    # 将孤立项目分配给系统管理员用户（如果存在）
                    admin_user = db.query(User).filter(User.username == 'admin').first()
                    if admin_user:
                        for project_row in orphaned_projects:
                            project_id, project_name = project_row
                            db.execute(text("""
                                UPDATE projects 
                                SET owner_id = :admin_id 
                                WHERE id = :project_id
                            """), {"admin_id": admin_user.id, "project_id": project_id})
                            logger.info(f"将孤立项目 {project_name} 分配给管理员")
                        
                        db.commit()
                        report['fixes_applied'].append({
                            'type': 'reassign_orphaned_projects',
                            'count': len(orphaned_projects),
                            'priority': 'critical',
                            'message': f'将 {len(orphaned_projects)} 个孤立项目分配给管理员'
                        })
                    else:
                        # 如果没有管理员用户，删除孤立项目
                        for project_row in orphaned_projects:
                            project_id, project_name = project_row
                            db.execute(text("DELETE FROM projects WHERE id = :project_id"), 
                                     {"project_id": project_id})
                            logger.warning(f"删除孤立项目 {project_name}")
                        
                        db.commit()
                        report['fixes_applied'].append({
                            'type': 'delete_orphaned_projects',
                            'count': len(orphaned_projects),
                            'priority': 'critical',
                            'message': f'删除了 {len(orphaned_projects)} 个孤立项目'
                        })
                
            except Exception as e:
                logger.error(f"修复外键问题失败: {e}")
                report['errors'].append({
                    'type': 'foreign_key_fix_error',
                    'error': str(e),
                    'severity': 'high'
                })
    
    async def _fix_data_consistency_issues(self, report: dict):
        """修复数据一致性问题"""
        
        logger.info("📊 修复数据一致性问题...")
        
        with SessionLocal() as db:
            try:
                # 修复项目文献计数
                projects_with_wrong_count = db.execute(text("""
                    SELECT p.id, p.name, 
                           COALESCE(p.literature_count, 0) as recorded_count,
                           COUNT(pla.literature_id) as actual_count
                    FROM projects p
                    LEFT JOIN project_literature_associations pla ON p.id = pla.project_id
                    GROUP BY p.id, p.name, p.literature_count
                    HAVING COALESCE(p.literature_count, 0) != COUNT(pla.literature_id)
                """)).fetchall()
                
                for project_row in projects_with_wrong_count:
                    project_id, project_name, recorded_count, actual_count = project_row
                    
                    db.execute(text("""
                        UPDATE projects 
                        SET literature_count = :actual_count,
                            updated_at = NOW()
                        WHERE id = :project_id
                    """), {"actual_count": actual_count, "project_id": project_id})
                    
                    logger.info(f"修复项目 {project_name} 的文献计数: {recorded_count} -> {actual_count}")
                
                if projects_with_wrong_count:
                    db.commit()
                    report['fixes_applied'].append({
                        'type': 'fix_literature_counts',
                        'count': len(projects_with_wrong_count),
                        'priority': 'medium',
                        'message': f'修复了 {len(projects_with_wrong_count)} 个项目的文献计数'
                    })
                
                # 修复任务状态不一致
                inconsistent_tasks = db.execute(text("""
                    UPDATE tasks 
                    SET status = 'failed',
                        error_message = '任务超时未完成',
                        updated_at = NOW()
                    WHERE status = 'running' 
                    AND created_at < NOW() - INTERVAL '24 hours'
                    RETURNING id, title
                """)).fetchall()
                
                if inconsistent_tasks:
                    report['fixes_applied'].append({
                        'type': 'fix_stale_tasks',
                        'count': len(inconsistent_tasks),
                        'priority': 'medium',
                        'message': f'修复了 {len(inconsistent_tasks)} 个超时任务的状态'
                    })
                
                # 修复文献处理状态
                inconsistent_literature = db.execute(text("""
                    UPDATE literature 
                    SET parsing_status = 'failed'
                    WHERE parsing_status = 'processing' 
                    AND updated_at < NOW() - INTERVAL '2 hours'
                    RETURNING id, title
                """)).fetchall()
                
                if inconsistent_literature:
                    report['fixes_applied'].append({
                        'type': 'fix_stale_literature_processing',
                        'count': len(inconsistent_literature),
                        'priority': 'medium',
                        'message': f'修复了 {len(inconsistent_literature)} 篇文献的处理状态'
                    })
                
            except Exception as e:
                logger.error(f"修复数据一致性问题失败: {e}")
                report['errors'].append({
                    'type': 'consistency_fix_error',
                    'error': str(e),
                    'severity': 'high'
                })
    
    async def _cleanup_orphaned_data(self, report: dict):
        """清理孤立数据"""
        
        logger.info("🧹 清理孤立数据...")
        
        with SessionLocal() as db:
            try:
                # 清理孤立的任务进度
                orphaned_progress = db.execute(text("""
                    DELETE FROM task_progress 
                    WHERE task_id NOT IN (SELECT id FROM tasks)
                    RETURNING id
                """)).fetchall()
                
                if orphaned_progress:
                    report['fixes_applied'].append({
                        'type': 'cleanup_orphaned_task_progress',
                        'count': len(orphaned_progress),
                        'priority': 'low',
                        'message': f'清理了 {len(orphaned_progress)} 条孤立的任务进度记录'
                    })
                
                # 清理孤立的文献段落
                orphaned_segments = db.execute(text("""
                    DELETE FROM literature_segments 
                    WHERE literature_id NOT IN (SELECT id FROM literature)
                    RETURNING id
                """)).fetchall()
                
                if orphaned_segments:
                    report['fixes_applied'].append({
                        'type': 'cleanup_orphaned_segments',
                        'count': len(orphaned_segments),
                        'priority': 'medium',
                        'message': f'清理了 {len(orphaned_segments)} 个孤立的文献段落'
                    })
                
                # 清理过期的临时数据
                expired_temp_data = db.execute(text("""
                    DELETE FROM tasks 
                    WHERE status = 'cancelled' 
                    AND updated_at < NOW() - INTERVAL '7 days'
                    RETURNING id
                """)).fetchall()
                
                if expired_temp_data:
                    report['fixes_applied'].append({
                        'type': 'cleanup_expired_temp_data',
                        'count': len(expired_temp_data),
                        'priority': 'low',
                        'message': f'清理了 {len(expired_temp_data)} 条过期的临时数据'
                    })
                
            except Exception as e:
                logger.error(f"清理孤立数据失败: {e}")
                report['errors'].append({
                    'type': 'cleanup_error',
                    'error': str(e),
                    'severity': 'medium'
                })
    
    async def _fix_index_issues(self, report: dict):
        """修复索引问题"""
        
        logger.info("📊 修复索引问题...")
        
        missing_indexes = [
            # 用户相关索引
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_email_active ON users(email, is_active) WHERE is_active = true",
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_last_login ON users(last_login DESC) WHERE last_login IS NOT NULL",
            
            # 项目相关索引
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_projects_owner_status ON projects(owner_id, status, created_at DESC)",
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_projects_research_field ON projects(research_direction) WHERE research_direction IS NOT NULL",
            
            # 文献相关索引
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_literature_year_journal ON literature(publication_year DESC, journal) WHERE publication_year IS NOT NULL",
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_literature_quality_score ON literature(quality_score DESC) WHERE quality_score IS NOT NULL",
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_literature_parsing_status ON literature(parsing_status, updated_at DESC)",
            
            # 任务相关索引
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_status_created ON tasks(status, created_at DESC)",
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_task_progress_task_step ON task_progress(task_id, step_name, started_at DESC)",
            
            # 全文搜索索引
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_literature_fulltext ON literature USING gin(to_tsvector('english', title || ' ' || COALESCE(abstract, '')))",
        ]
        
        created_indexes = 0
        
        try:
            async with engine.begin() as conn:
                for index_sql in missing_indexes:
                    try:
                        await conn.execute(text(index_sql))
                        created_indexes += 1
                        logger.info(f"创建索引: {index_sql.split('idx_')[1].split(' ')[0] if 'idx_' in index_sql else 'unknown'}")
                    except Exception as e:
                        if "already exists" not in str(e).lower():
                            logger.warning(f"创建索引失败: {e}")
            
            if created_indexes > 0:
                report['fixes_applied'].append({
                    'type': 'create_missing_indexes',
                    'count': created_indexes,
                    'priority': 'medium',
                    'message': f'创建了 {created_indexes} 个缺失的索引'
                })
                
        except Exception as e:
            logger.error(f"修复索引问题失败: {e}")
            report['errors'].append({
                'type': 'index_fix_error',
                'error': str(e),
                'severity': 'medium'
            })
    
    async def _update_statistics(self, report: dict):
        """更新统计数据"""
        
        logger.info("📈 更新统计数据...")
        
        with SessionLocal() as db:
            try:
                # 更新用户项目计数
                db.execute(text("""
                    UPDATE user_memberships 
                    SET total_projects = (
                        SELECT COUNT(*) 
                        FROM projects 
                        WHERE owner_id = user_memberships.user_id
                    )
                """))
                
                # 更新项目文献计数
                db.execute(text("""
                    UPDATE projects 
                    SET literature_count = (
                        SELECT COUNT(*) 
                        FROM project_literature_associations 
                        WHERE project_id = projects.id
                    )
                """))
                
                db.commit()
                
                report['fixes_applied'].append({
                    'type': 'update_statistics',
                    'priority': 'low',
                    'message': '更新了所有统计数据'
                })
                
            except Exception as e:
                logger.error(f"更新统计数据失败: {e}")
                report['errors'].append({
                    'type': 'statistics_update_error',
                    'error': str(e),
                    'severity': 'low'
                })
    
    async def _create_missing_indexes(self, report: dict):
        """创建缺失的索引"""
        
        logger.info("🚀 创建性能优化索引...")
        
        performance_indexes = [
            # 向量搜索索引
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_literature_title_embedding ON literature USING ivfflat (title_embedding vector_cosine_ops) WITH (lists = 1000)",
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_literature_abstract_embedding ON literature USING ivfflat (abstract_embedding vector_cosine_ops) WITH (lists = 1000)",
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_segments_content_embedding ON literature_segments USING ivfflat (content_embedding vector_cosine_ops) WITH (lists = 1000)",
            
            # 复合索引
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_literature_project_status_quality ON literature(project_id, parsing_status, quality_score DESC NULLS LAST)",
            "CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_project_type_status ON tasks(project_id, task_type, status, created_at DESC)",
        ]
        
        created_count = 0
        
        try:
            async with engine.begin() as conn:
                for index_sql in performance_indexes:
                    try:
                        await conn.execute(text(index_sql))
                        created_count += 1
                    except Exception as e:
                        if "already exists" not in str(e).lower():
                            logger.warning(f"创建性能索引失败: {e}")
            
            if created_count > 0:
                report['fixes_applied'].append({
                    'type': 'create_performance_indexes',
                    'count': created_count,
                    'priority': 'medium',
                    'message': f'创建了 {created_count} 个性能优化索引'
                })
                
        except Exception as e:
            logger.error(f"创建性能索引失败: {e}")
    
    async def _optimize_table_structure(self, report: dict):
        """优化表结构"""
        
        logger.info("⚡ 优化表结构...")
        
        optimizations = [
            # 更新表统计信息
            "ANALYZE users",
            "ANALYZE projects", 
            "ANALYZE literature",
            "ANALYZE tasks",
            
            # 清理无用的自动增长值
            "SELECT setval('users_id_seq', (SELECT MAX(id) FROM users))",
            "SELECT setval('projects_id_seq', (SELECT MAX(id) FROM projects))",
            "SELECT setval('literature_id_seq', (SELECT MAX(id) FROM literature))",
            "SELECT setval('tasks_id_seq', (SELECT MAX(id) FROM tasks))",
        ]
        
        optimized_count = 0
        
        try:
            async with engine.begin() as conn:
                for optimization_sql in optimizations:
                    try:
                        await conn.execute(text(optimization_sql))
                        optimized_count += 1
                    except Exception as e:
                        logger.warning(f"表优化失败: {e}")
            
            if optimized_count > 0:
                report['fixes_applied'].append({
                    'type': 'table_structure_optimization',
                    'count': optimized_count,
                    'priority': 'low',
                    'message': f'执行了 {optimized_count} 项表结构优化'
                })
                
        except Exception as e:
            logger.error(f"表结构优化失败: {e}")

async def main():
    """主修复流程"""
    
    print("🔧 科研文献智能分析平台 - 数据库修复工具")
    print("=" * 50)
    
    fixer = DatabaseFixer()
    
    # 运行修复
    fix_report = await fixer.run_comprehensive_fix()
    
    # 输出报告
    print(f"\n📋 修复报告:")
    print(f"   开始时间: {fix_report['started_at']}")
    print(f"   完成时间: {fix_report.get('completed_at', '未完成')}")
    print(f"   修复项目: {fix_report['summary']['total_fixes']}")
    print(f"   关键修复: {fix_report['summary']['critical_fixes']}")
    print(f"   错误数量: {fix_report['summary']['errors_encountered']}")
    print(f"   执行时间: {fix_report['summary']['duration_seconds']:.2f} 秒")
    
    if fix_report['fixes_applied']:
        print(f"\n✅ 应用的修复:")
        for fix in fix_report['fixes_applied']:
            priority_emoji = {'critical': '🔴', 'high': '🟠', 'medium': '🟡', 'low': '🟢'}
            emoji = priority_emoji.get(fix['priority'], '⚪')
            print(f"   {emoji} {fix['message']}")
    
    if fix_report['errors']:
        print(f"\n❌ 修复过程中的错误:")
        for error in fix_report['errors']:
            print(f"   🔴 {error['type']}: {error.get('message', error.get('error'))}")
    
    # 保存详细报告
    report_file = f"database_fix_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(report_file, 'w', encoding='utf-8') as f:
        json.dump(fix_report, f, indent=2, default=str, ensure_ascii=False)
    
    print(f"\n📄 详细报告已保存到: {report_file}")
    
    if fix_report['summary']['errors_encountered'] == 0:
        print("\n🎉 数据库修复成功完成！")
        return 0
    else:
        print("\n⚠️  修复过程中遇到错误，请检查日志")
        return 1

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)