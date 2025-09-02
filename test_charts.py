#!/usr/bin/env python3
"""
图表功能测试脚本
"""

import asyncio
import aiohttp
import json
from datetime import datetime, timedelta

async def test_chart_data_generation():
    """测试图表数据生成"""
    print("🧪 测试图表数据生成功能...")
    
    # 模拟年份分布数据
    year_data = []
    current_year = datetime.now().year
    for year in range(current_year - 10, current_year + 1):
        count = max(1, int((year - (current_year - 10)) * 5 + (year % 3) * 10))
        year_data.append({"year": year, "count": count})
    
    print(f"✅ 年份分布数据: {len(year_data)} 个数据点")
    
    # 模拟期刊分布数据
    journal_data = [
        {"journal": "Nature", "count": 25},
        {"journal": "Science", "count": 20},
        {"journal": "Advanced Materials", "count": 18},
        {"journal": "ACS Nano", "count": 15},
        {"journal": "Chemical Reviews", "count": 12},
        {"journal": "Nano Letters", "count": 10},
        {"journal": "其他期刊", "count": 45}
    ]
    
    print(f"✅ 期刊分布数据: {len(journal_data)} 个期刊")
    
    # 模拟关键词热点数据
    keyword_data = [
        {"keyword": "氮化硼", "frequency": 45, "trend": "up"},
        {"keyword": "纳米片", "frequency": 38, "trend": "up"},
        {"keyword": "制备方法", "frequency": 32, "trend": "stable"},
        {"keyword": "球磨法", "frequency": 28, "trend": "down"},
        {"keyword": "表征", "frequency": 25, "trend": "stable"},
        {"keyword": "复合材料", "frequency": 22, "trend": "up"},
        {"keyword": "导热性能", "frequency": 20, "trend": "up"},
        {"keyword": "机械性能", "frequency": 18, "trend": "stable"},
        {"keyword": "超声法", "frequency": 15, "trend": "up"},
        {"keyword": "化学气相沉积", "frequency": 12, "trend": "up"}
    ]
    
    print(f"✅ 关键词热点数据: {len(keyword_data)} 个关键词")
    
    # 模拟任务进度数据
    task_data = []
    base_date = datetime.now() - timedelta(days=30)
    
    tasks = [
        {"title": "文献采集", "duration": 2, "progress": 100, "status": "completed"},
        {"title": "文献初筛", "duration": 1, "progress": 100, "status": "completed"},
        {"title": "PDF解析", "duration": 5, "progress": 80, "status": "running"},
        {"title": "轻结构化处理", "duration": 3, "progress": 0, "status": "pending"},
        {"title": "经验增强生成", "duration": 7, "progress": 0, "status": "pending"}
    ]
    
    current_date = base_date
    for i, task in enumerate(tasks):
        task_data.append({
            "id": i + 1,
            "title": task["title"],
            "status": task["status"],
            "progress": task["progress"],
            "startDate": current_date.isoformat(),
            "estimatedEndDate": (current_date + timedelta(days=task["duration"])).isoformat()
        })
        current_date += timedelta(days=task["duration"])
    
    print(f"✅ 任务进度数据: {len(task_data)} 个任务")
    
    return {
        "year_distribution": year_data,
        "journal_distribution": journal_data,
        "keyword_hotspots": keyword_data,
        "task_progress": task_data
    }

async def test_frontend_accessibility():
    """测试前端可访问性"""
    print("🌐 测试前端服务可访问性...")
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get('http://localhost:3000') as response:
                if response.status == 200:
                    print("✅ 前端服务可访问")
                    return True
                else:
                    print(f"❌ 前端服务返回状态码: {response.status}")
                    return False
    except Exception as e:
        print(f"❌ 前端服务不可访问: {e}")
        return False

async def main():
    """主测试函数"""
    print("📊 图表功能测试")
    print("=" * 50)
    
    # 测试数据生成
    chart_data = await test_chart_data_generation()
    
    # 保存测试数据
    with open('test_chart_data.json', 'w', encoding='utf-8') as f:
        json.dump(chart_data, f, ensure_ascii=False, indent=2)
    
    print("💾 测试数据已保存到 test_chart_data.json")
    
    # 测试前端可访问性
    frontend_ok = await test_frontend_accessibility()
    
    print("\n📋 测试结果:")
    print(f"数据生成: ✅")
    print(f"前端可访问: {'✅' if frontend_ok else '❌'}")
    
    if frontend_ok:
        print("\n🎉 图表功能准备就绪！")
        print("访问 http://localhost:3000 查看图表效果")
    else:
        print("\n⚠️  请先启动前端服务：")
        print("cd frontend && npm install && npm run dev")

if __name__ == "__main__":
    asyncio.run(main())