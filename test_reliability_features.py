#!/usr/bin/env python3
"""
测试可靠性优化功能
演示文献可靠性评估、排序和偏离检测功能
"""

import asyncio
import json
from datetime import datetime
from sqlalchemy.orm import Session
from backend.app.core.database import SessionLocal
from backend.app.models.literature import Literature, LiteratureSegment
from backend.app.models.project import Project
from backend.app.models.user import User
from backend.app.services.literature_reliability_service import LiteratureReliabilityService
from backend.app.services.experience_engine import EnhancedExperienceEngine


async def create_test_data(db: Session):
    """创建测试数据"""
    print("创建测试数据...")
    
    # 创建测试用户
    user = User(
        username="test_user",
        email="test@example.com",
        hashed_password="hashed_password",
        is_active=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # 创建测试项目
    project = Project(
        name="可靠性测试项目",
        description="测试文献可靠性评估功能",
        owner_id=user.id,
        keywords=["材料科学", "纳米技术", "催化"]
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    
    # 创建测试文献（不同可靠性等级）
    literature_data = [
        {
            "title": "High Impact Nature Paper on Advanced Materials",
            "journal": "Nature",
            "impact_factor": 42.8,
            "citation_count": 1500,
            "publication_year": 2023,
            "authors": ["Smith, J.", "Wang, L."],
            "abstract": "Revolutionary breakthrough in nanomaterial synthesis...",
            "doi": "10.1038/nature.2023.001"
        },
        {
            "title": "Solid Research in Advanced Materials Journal",
            "journal": "Advanced Materials",
            "impact_factor": 27.4,
            "citation_count": 450,
            "publication_year": 2022,
            "authors": ["Chen, X.", "Brown, M."],
            "abstract": "Systematic study of catalytic properties...",
            "doi": "10.1002/adma.2022.001"
        },
        {
            "title": "Conference Paper on Material Properties",
            "journal": "Materials Conference Proceedings",
            "impact_factor": 1.2,
            "citation_count": 15,
            "publication_year": 2021,
            "authors": ["Liu, Y."],
            "abstract": "Preliminary investigation of material behavior...",
            "doi": "10.1016/conf.2021.001"
        },
        {
            "title": "Preprint on Controversial Results",
            "journal": "arXiv Preprint",
            "impact_factor": None,
            "citation_count": 3,
            "publication_year": 2024,
            "authors": ["Zhang, Q."],
            "abstract": "Contradictory findings on established theories...",
            "doi": "arXiv:2024.001"
        }
    ]
    
    literature_objects = []
    for data in literature_data:
        literature = Literature(
            title=data["title"],
            journal=data["journal"],
            impact_factor=data["impact_factor"],
            citation_count=data["citation_count"],
            publication_year=data["publication_year"],
            authors=data["authors"],
            abstract=data["abstract"],
            doi=data["doi"],
            source_platform="test_data"
        )
        db.add(literature)
        literature_objects.append(literature)
    
    db.commit()
    
    # 关联文献到项目
    for literature in literature_objects:
        project.literature.append(literature)
    db.commit()
    
    # 为每个文献创建测试段落
    for i, literature in enumerate(literature_objects):
        segment = LiteratureSegment(
            literature_id=literature.id,
            segment_type="experimental_method",
            section_title="Experimental Methods",
            content=f"This is test content for literature {i+1}. " + 
                   "It contains experimental procedures and findings that " +
                   "demonstrate the reliability assessment capabilities.",
            structured_data={
                "method": f"Test method {i+1}",
                "parameters": {"temperature": 300 + i*50, "pressure": 1 + i*0.1}
            },
            extraction_confidence=0.9
        )
        db.add(segment)
    
    db.commit()
    
    print(f"测试数据创建完成：用户ID={user.id}, 项目ID={project.id}")
    return user, project, literature_objects


async def test_reliability_assessment(db: Session, literature_objects):
    """测试可靠性评估功能"""
    print("\n=== 测试可靠性评估功能 ===")
    
    reliability_service = LiteratureReliabilityService(db)
    
    # 批量评估文献可靠性
    result = await reliability_service.batch_evaluate_literature_reliability(literature_objects)
    
    print(f"可靠性评估结果: {result['success']}")
    print(f"处理文献数量: {result['total_processed']}")
    
    # 显示每篇文献的可靠性评分
    print("\n文献可靠性评分:")
    for lit in literature_objects:
        print(f"- {lit.title[:50]}...")
        print(f"  期刊: {lit.journal}")
        print(f"  影响因子: {lit.impact_factor}")
        print(f"  引用数: {lit.citation_count}")
        print(f"  可靠性评分: {lit.reliability_score:.3f}")
        print(f"  可靠性等级: {lit.source_reliability}")
        print()


async def test_literature_sorting(db: Session, literature_objects):
    """测试文献排序功能"""
    print("\n=== 测试文献排序功能 ===")
    
    reliability_service = LiteratureReliabilityService(db)
    
    # 按可靠性排序（高可靠性优先）
    sorted_literature = reliability_service.sort_literature_by_reliability(
        literature_objects, prioritize_high_reliability=True
    )
    
    print("按可靠性排序结果（高可靠性优先）:")
    for i, lit in enumerate(sorted_literature, 1):
        print(f"{i}. {lit.title[:50]}...")
        print(f"   可靠性评分: {lit.reliability_score:.3f} ({lit.source_reliability})")
        print(f"   影响因子: {lit.impact_factor}, 引用数: {lit.citation_count}")
        print()


async def test_deviation_detection(db: Session, literature_objects):
    """测试偏离检测功能"""
    print("\n=== 测试偏离检测功能 ===")
    
    reliability_service = LiteratureReliabilityService(db)
    
    # 模拟现有经验
    existing_experience = """
    基于高质量文献的经验总结：
    1. 纳米材料的催化性能与粒径呈反比关系
    2. 温度控制在300-400K范围内效果最佳
    3. 压力参数应保持在1-2 atm之间
    4. 反应时间通常需要2-4小时
    """
    
    # 测试不同文献的偏离度
    for i, literature in enumerate(literature_objects):
        segment = db.query(LiteratureSegment).filter(
            LiteratureSegment.literature_id == literature.id
        ).first()
        
        if segment:
            # 计算偏离度
            deviation_result = await reliability_service.calculate_experience_deviation(
                segment.content,
                existing_experience,
                "纳米材料催化研究"
            )
            
            # 判断是否跳过
            skip_result = await reliability_service.should_skip_literature(
                literature, deviation_result
            )
            
            print(f"文献 {i+1}: {literature.title[:40]}...")
            print(f"  可靠性评分: {literature.reliability_score:.3f}")
            print(f"  总偏离度: {deviation_result.get('overall_deviation', 'N/A')}")
            print(f"  推荐动作: {deviation_result.get('recommendation', 'N/A')}")
            print(f"  是否跳过: {'是' if skip_result['should_skip'] else '否'}")
            if skip_result['should_skip']:
                print(f"  跳过原因: {skip_result['skip_reasons']}")
            print()


async def test_enhanced_experience_generation(db: Session, project, literature_objects):
    """测试增强版经验生成"""
    print("\n=== 测试增强版经验生成 ===")
    
    # 获取文献段落
    literature_segments = db.query(LiteratureSegment).join(Literature).filter(
        Literature.projects.any(id=project.id)
    ).all()
    
    print(f"找到 {len(literature_segments)} 个文献段落")
    
    # 创建增强版经验引擎
    experience_engine = EnhancedExperienceEngine(db)
    
    # 运行可靠性优化的经验增强
    research_question = "如何优化纳米材料的催化性能？"
    
    print(f"开始可靠性优化的经验生成...")
    print(f"研究问题: {research_question}")
    
    # 注意：这里只是演示，实际运行需要AI服务
    print("注意：完整的经验生成需要配置AI服务（OpenAI API）")
    print("当前演示了可靠性评估、排序和偏离检测的核心逻辑")


async def main():
    """主测试函数"""
    print("开始测试可靠性优化功能")
    print("=" * 50)
    
    db = SessionLocal()
    try:
        # 1. 创建测试数据
        user, project, literature_objects = await create_test_data(db)
        
        # 2. 测试可靠性评估
        await test_reliability_assessment(db, literature_objects)
        
        # 3. 测试文献排序
        await test_literature_sorting(db, literature_objects)
        
        # 4. 测试偏离检测
        await test_deviation_detection(db, literature_objects)
        
        # 5. 测试增强版经验生成
        await test_enhanced_experience_generation(db, project, literature_objects)
        
        print("\n=== 测试完成 ===")
        print("新功能总结:")
        print("✓ 文献可靠性评估：基于影响因子、引用数、来源等多维度评估")
        print("✓ 智能排序：优先处理高可靠性文献")
        print("✓ 偏离检测：识别与现有经验冲突的低质量文献")
        print("✓ 自动过滤：跳过偏离度过大的低可靠性文献")
        print("✓ 经验增强：基于可靠性优化的迭代式经验生成")
        
    except Exception as e:
        print(f"测试过程中出现错误: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(main())