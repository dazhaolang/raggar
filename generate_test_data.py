#!/usr/bin/env python3
"""
生成图表测试数据
"""

import json
from datetime import datetime, timedelta

def generate_chart_test_data():
    """生成图表测试数据"""
    print("📊 生成图表测试数据...")
    
    # 年份分布数据
    current_year = datetime.now().year
    year_data = []
    for year in range(current_year - 10, current_year + 1):
        count = max(1, int((year - (current_year - 10)) * 5 + (year % 3) * 10))
        year_data.append({"year": year, "count": count})
    
    # 期刊分布数据
    journal_data = [
        {"journal": "Nature", "count": 25},
        {"journal": "Science", "count": 20},
        {"journal": "Advanced Materials", "count": 18},
        {"journal": "ACS Nano", "count": 15},
        {"journal": "Chemical Reviews", "count": 12},
        {"journal": "Nano Letters", "count": 10},
        {"journal": "Journal of Materials Chemistry", "count": 8},
        {"journal": "Applied Physics Letters", "count": 6},
        {"journal": "其他期刊", "count": 45}
    ]
    
    # 关键词热点数据
    keyword_data = [
        {"keyword": "氮化硼", "frequency": 45, "trend": "up", "category": "材料"},
        {"keyword": "纳米片", "frequency": 38, "trend": "up", "category": "结构"},
        {"keyword": "制备方法", "frequency": 32, "trend": "stable", "category": "工艺"},
        {"keyword": "球磨法", "frequency": 28, "trend": "down", "category": "工艺"},
        {"keyword": "表征", "frequency": 25, "trend": "stable", "category": "分析"},
        {"keyword": "复合材料", "frequency": 22, "trend": "up", "category": "应用"},
        {"keyword": "导热性能", "frequency": 20, "trend": "up", "category": "性能"},
        {"keyword": "机械性能", "frequency": 18, "trend": "stable", "category": "性能"},
        {"keyword": "超声法", "frequency": 15, "trend": "up", "category": "工艺"},
        {"keyword": "化学气相沉积", "frequency": 12, "trend": "up", "category": "工艺"},
        {"keyword": "拉曼光谱", "frequency": 10, "trend": "stable", "category": "表征"},
        {"keyword": "扫描电镜", "frequency": 9, "trend": "stable", "category": "表征"},
        {"keyword": "热稳定性", "frequency": 8, "trend": "up", "category": "性能"},
        {"keyword": "电化学性能", "frequency": 7, "trend": "up", "category": "性能"},
        {"keyword": "分子动力学", "frequency": 6, "trend": "up", "category": "计算"}
    ]
    
    # 引用趋势数据
    citation_data = []
    for year in range(current_year - 5, current_year + 1):
        avg_citations = 15 + (year - (current_year - 5)) * 3 + (year % 2) * 5
        total_citations = avg_citations * (10 + year % 4)
        literature_count = 10 + year % 4
        
        citation_data.append({
            "year": year,
            "avgCitations": avg_citations,
            "totalCitations": total_citations,
            "literatureCount": literature_count
        })
    
    # 任务进度数据
    base_date = datetime.now() - timedelta(days=30)
    task_data = []
    
    tasks = [
        {"title": "文献采集", "duration": 2, "progress": 100, "status": "completed"},
        {"title": "文献初筛", "duration": 1, "progress": 100, "status": "completed"},
        {"title": "PDF解析", "duration": 5, "progress": 80, "status": "running"},
        {"title": "轻结构化处理", "duration": 3, "progress": 20, "status": "running"},
        {"title": "经验增强生成", "duration": 7, "progress": 0, "status": "pending"},
        {"title": "主经验库构建", "duration": 2, "progress": 0, "status": "pending"}
    ]
    
    current_date = base_date
    for i, task in enumerate(tasks):
        end_date = current_date + timedelta(days=task["duration"])
        actual_end = end_date if task["status"] == "completed" else None
        
        task_data.append({
            "id": i + 1,
            "title": task["title"],
            "status": task["status"],
            "progress": task["progress"],
            "startDate": current_date.isoformat(),
            "estimatedEndDate": end_date.isoformat(),
            "actualEndDate": actual_end.isoformat() if actual_end else None
        })
        current_date += timedelta(days=1)  # 任务间隔1天
    
    # 组合所有数据
    test_data = {
        "year_distribution": year_data,
        "journal_distribution": journal_data,
        "keyword_hotspots": keyword_data,
        "citation_trends": citation_data,
        "task_progress": task_data,
        "generated_at": datetime.now().isoformat(),
        "data_summary": {
            "total_literature": sum(item["count"] for item in year_data),
            "total_journals": len(journal_data),
            "total_keywords": len(keyword_data),
            "project_duration_days": (current_date - base_date).days
        }
    }
    
    return test_data

def main():
    """主函数"""
    print("📊 图表数据生成器")
    print("=" * 50)
    
    # 生成测试数据
    test_data = generate_chart_test_data()
    
    # 保存到文件
    with open('frontend/public/test_chart_data.json', 'w', encoding='utf-8') as f:
        json.dump(test_data, f, ensure_ascii=False, indent=2)
    
    print(f"💾 测试数据已保存到 frontend/public/test_chart_data.json")
    
    # 显示数据摘要
    summary = test_data["data_summary"]
    print(f"\n📋 数据摘要:")
    print(f"   总文献数: {summary['total_literature']}")
    print(f"   期刊数量: {summary['total_journals']}")
    print(f"   关键词数: {summary['total_keywords']}")
    print(f"   项目周期: {summary['project_duration_days']} 天")
    
    print(f"\n✅ 图表测试数据生成完成！")
    print(f"🎯 下一步: 启动前端服务查看图表效果")

if __name__ == "__main__":
    main()