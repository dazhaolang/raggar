#!/usr/bin/env python3
"""
搜索功能测试脚本
"""

import json
from datetime import datetime, timedelta

def generate_search_test_data():
    """生成搜索功能测试数据"""
    print("🔍 生成搜索功能测试数据...")
    
    # 模拟文献数据用于搜索测试
    test_literature = []
    
    # 高质量文献
    high_quality_papers = [
        {
            "id": 1,
            "title": "High-Quality Boron Nitride Nanosheets Prepared by Ball Milling",
            "authors": ["Zhang Wei", "Li Ming", "Wang Xiaoli"],
            "abstract": "This study presents a novel ball milling method for preparing high-quality boron nitride nanosheets with excellent thermal conductivity.",
            "journal": "Nature Materials",
            "publication_year": 2023,
            "citation_count": 156,
            "quality_score": 92.5,
            "is_processed": True
        },
        {
            "id": 2,
            "title": "Ultrasonic Synthesis of BN Nanosheets for Thermal Management",
            "authors": ["Chen Jian", "Liu Hui", "Yang Feng"],
            "abstract": "Ultrasonic method enables efficient synthesis of boron nitride nanosheets with superior thermal properties for electronic applications.",
            "journal": "Science",
            "publication_year": 2022,
            "citation_count": 203,
            "quality_score": 95.2,
            "is_processed": True
        }
    ]
    
    # 中等质量文献
    medium_quality_papers = [
        {
            "id": 3,
            "title": "Chemical Vapor Deposition of Boron Nitride Films",
            "authors": ["Brown John", "Smith Sarah"],
            "abstract": "CVD method for growing boron nitride films on various substrates with controlled thickness and properties.",
            "journal": "Advanced Materials",
            "publication_year": 2021,
            "citation_count": 78,
            "quality_score": 72.3,
            "is_processed": True
        },
        {
            "id": 4,
            "title": "Mechanical Properties of BN Nanocomposites",
            "authors": ["Davis Michael", "Wilson Jennifer"],
            "abstract": "Investigation of mechanical properties enhancement in polymer composites reinforced with boron nitride nanoparticles.",
            "journal": "Composites Science and Technology",
            "publication_year": 2020,
            "citation_count": 45,
            "quality_score": 68.7,
            "is_processed": False
        }
    ]
    
    # 低质量文献
    low_quality_papers = [
        {
            "id": 5,
            "title": "Study on BN Preparation Methods",
            "authors": ["Kim Soo", "Park Min"],
            "abstract": "A review of various preparation methods for boron nitride materials and their applications.",
            "journal": "Materials Research Bulletin",
            "publication_year": 2019,
            "citation_count": 12,
            "quality_score": 45.2,
            "is_processed": False
        }
    ]
    
    test_literature = high_quality_papers + medium_quality_papers + low_quality_papers
    
    # 搜索建议数据
    search_suggestions = [
        {"text": "boron nitride", "type": "keyword", "frequency": 45, "category": "材料"},
        {"text": "nanosheets", "type": "keyword", "frequency": 38, "category": "结构"},
        {"text": "ball milling", "type": "keyword", "frequency": 28, "category": "工艺"},
        {"text": "thermal conductivity", "type": "keyword", "frequency": 25, "category": "性能"},
        {"text": "Zhang Wei", "type": "author", "frequency": 12},
        {"text": "Nature Materials", "type": "journal", "frequency": 8},
        {"text": "ultrasonic synthesis", "type": "recent", "frequency": 15},
        {"text": "CVD method", "type": "popular", "frequency": 20}
    ]
    
    # 搜索历史数据
    search_history = []
    base_time = datetime.now()
    
    history_items = [
        {
            "query": "boron nitride nanosheets",
            "filters": {
                "keywords": ["boron nitride", "nanosheets"],
                "yearRange": {"start": 2020, "end": 2023},
                "minCitations": 50,
                "sortBy": "citations"
            },
            "resultCount": 15,
            "isFavorite": True,
            "hours_ago": 2
        },
        {
            "query": "ball milling method",
            "filters": {
                "keywords": ["ball milling"],
                "authors": ["Zhang Wei"],
                "minQualityScore": 70
            },
            "resultCount": 8,
            "isFavorite": False,
            "hours_ago": 6
        },
        {
            "query": "thermal conductivity",
            "filters": {
                "keywords": ["thermal conductivity"],
                "journals": ["Nature Materials", "Science"],
                "yearRange": {"start": 2022}
            },
            "resultCount": 23,
            "isFavorite": True,
            "hours_ago": 24
        },
        {
            "query": "高质量文献",
            "filters": {
                "minCitations": 100,
                "minQualityScore": 80,
                "processingStatus": ["processed"]
            },
            "resultCount": 12,
            "isFavorite": False,
            "hours_ago": 72
        }
    ]
    
    for i, item in enumerate(history_items):
        search_history.append({
            "id": f"history_{i+1}",
            "query": item["query"],
            "filters": item["filters"],
            "timestamp": (base_time - timedelta(hours=item["hours_ago"])).isoformat(),
            "resultCount": item["resultCount"],
            "isFavorite": item["isFavorite"]
        })
    
    # 筛选测试案例
    filter_test_cases = [
        {
            "name": "高质量文献筛选",
            "filters": {
                "minCitations": 100,
                "minQualityScore": 80,
                "processingStatus": ["processed"]
            },
            "expected_count": 2,
            "description": "筛选引用数≥100且质量评分≥80的已处理文献"
        },
        {
            "name": "近年文献筛选",
            "filters": {
                "yearRange": {"start": 2022, "end": 2023},
                "sortBy": "year",
                "sortOrder": "desc"
            },
            "expected_count": 2,
            "description": "筛选2022-2023年的文献，按年份降序排列"
        },
        {
            "name": "作者筛选",
            "filters": {
                "authors": ["Zhang Wei"],
                "sortBy": "citations",
                "sortOrder": "desc"
            },
            "expected_count": 1,
            "description": "筛选张伟作者的文献，按引用数降序排列"
        },
        {
            "name": "关键词组合筛选",
            "filters": {
                "keywords": ["boron nitride", "nanosheets"],
                "title": "boron nitride",
                "minCitations": 50
            },
            "expected_count": 2,
            "description": "组合关键词、标题和引用数筛选"
        }
    ]
    
    return {
        "test_literature": test_literature,
        "search_suggestions": search_suggestions,
        "search_history": search_history,
        "filter_test_cases": filter_test_cases,
        "generated_at": datetime.now().isoformat()
    }

def test_search_algorithms():
    """测试搜索算法"""
    print("🧪 测试搜索算法...")
    
    test_data = generate_search_test_data()
    literature = test_data["test_literature"]
    
    # 测试各种筛选条件
    test_results = []
    
    for test_case in test_data["filter_test_cases"]:
        print(f"\n测试案例: {test_case['name']}")
        print(f"描述: {test_case['description']}")
        
        # 模拟筛选逻辑
        filtered = literature.copy()
        filters = test_case["filters"]
        
        # 关键词筛选
        if filters.get("keywords"):
            filtered = [lit for lit in filtered 
                       if any(keyword.lower() in lit["title"].lower() or 
                             keyword.lower() in lit["abstract"].lower()
                             for keyword in filters["keywords"])]
        
        # 标题筛选
        if filters.get("title"):
            filtered = [lit for lit in filtered 
                       if filters["title"].lower() in lit["title"].lower()]
        
        # 作者筛选
        if filters.get("authors"):
            filtered = [lit for lit in filtered 
                       if any(author in lit["authors"] for author in filters["authors"])]
        
        # 年份筛选
        if filters.get("yearRange"):
            year_range = filters["yearRange"]
            start_year = year_range.get("start", 1900)
            end_year = year_range.get("end", 2024)
            filtered = [lit for lit in filtered 
                       if start_year <= lit["publication_year"] <= end_year]
        
        # 引用数筛选
        if filters.get("minCitations"):
            filtered = [lit for lit in filtered 
                       if lit["citation_count"] >= filters["minCitations"]]
        
        # 质量评分筛选
        if filters.get("minQualityScore"):
            filtered = [lit for lit in filtered 
                       if lit["quality_score"] >= filters["minQualityScore"]]
        
        # 处理状态筛选
        if filters.get("processingStatus"):
            status_list = filters["processingStatus"]
            if "processed" in status_list and "unprocessed" not in status_list:
                filtered = [lit for lit in filtered if lit["is_processed"]]
            elif "unprocessed" in status_list and "processed" not in status_list:
                filtered = [lit for lit in filtered if not lit["is_processed"]]
        
        result_count = len(filtered)
        expected_count = test_case["expected_count"]
        success = result_count == expected_count
        
        test_results.append({
            "name": test_case["name"],
            "expected": expected_count,
            "actual": result_count,
            "success": success
        })
        
        print(f"预期结果: {expected_count} 篇")
        print(f"实际结果: {result_count} 篇")
        print(f"测试结果: {'✅ 通过' if success else '❌ 失败'}")
    
    return test_results

def main():
    """主函数"""
    print("🔍 搜索功能测试")
    print("=" * 50)
    
    # 生成测试数据
    test_data = generate_search_test_data()
    
    # 保存测试数据
    with open('frontend/public/search_test_data.json', 'w', encoding='utf-8') as f:
        json.dump(test_data, f, ensure_ascii=False, indent=2)
    
    print("💾 搜索测试数据已保存到 frontend/public/search_test_data.json")
    
    # 测试搜索算法
    test_results = test_search_algorithms()
    
    # 显示测试结果
    print(f"\n📊 搜索算法测试结果:")
    print("=" * 50)
    
    passed = sum(1 for result in test_results if result["success"])
    total = len(test_results)
    
    for result in test_results:
        status = "✅ 通过" if result["success"] else "❌ 失败"
        print(f"{result['name']:<25} {status} ({result['actual']}/{result['expected']})")
    
    print("=" * 50)
    print(f"总计: {passed}/{total} 项测试通过")
    
    if passed == total:
        print("🎉 所有搜索功能测试通过！")
    else:
        print("⚠️  部分搜索功能需要调整")
    
    # 显示数据摘要
    print(f"\n📋 测试数据摘要:")
    print(f"   文献样本: {len(test_data['test_literature'])} 篇")
    print(f"   搜索建议: {len(test_data['search_suggestions'])} 个")
    print(f"   搜索历史: {len(test_data['search_history'])} 条")
    print(f"   测试案例: {len(test_data['filter_test_cases'])} 个")
    
    print(f"\n✅ 搜索功能测试数据生成完成！")

if __name__ == "__main__":
    main()