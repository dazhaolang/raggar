#!/usr/bin/env python3
"""
科研文献智能分析平台 - 系统功能测试脚本
"""

import asyncio
import aiohttp
import json
import time
from typing import Dict, Any

class SystemTester:
    def __init__(self, base_url: str = "http://localhost:8000"):
        self.base_url = base_url
        self.session = None
        self.auth_token = None
        
    async def __aenter__(self):
        self.session = aiohttp.ClientSession()
        return self
        
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        if self.session:
            await self.session.close()
    
    async def test_health_check(self) -> bool:
        """测试系统健康状态"""
        try:
            async with self.session.get(f"{self.base_url}/health") as response:
                if response.status == 200:
                    data = await response.json()
                    print(f"✅ 系统健康检查通过: {data}")
                    return True
                else:
                    print(f"❌ 系统健康检查失败: {response.status}")
                    return False
        except Exception as e:
            print(f"❌ 健康检查异常: {e}")
            return False
    
    async def test_user_registration(self) -> bool:
        """测试用户注册"""
        try:
            test_user = {
                "email": f"test_{int(time.time())}@test.com",
                "username": f"test_user_{int(time.time())}",
                "password": "test123456",
                "full_name": "测试用户",
                "institution": "测试大学",
                "research_field": "测试研究领域"
            }
            
            async with self.session.post(
                f"{self.base_url}/api/auth/register",
                json=test_user
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    self.auth_token = data["access_token"]
                    print(f"✅ 用户注册成功: {data['user_info']['username']}")
                    return True
                else:
                    error_data = await response.json()
                    print(f"❌ 用户注册失败: {error_data}")
                    return False
        except Exception as e:
            print(f"❌ 注册测试异常: {e}")
            return False
    
    async def test_project_creation(self) -> int:
        """测试项目创建"""
        try:
            project_data = {
                "name": f"测试项目_{int(time.time())}",
                "description": "这是一个系统测试项目",
                "research_direction": "氮化硼纳米材料研究",
                "keywords": ["BNS", "氮化硼", "纳米材料", "制备"]
            }
            
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            
            async with self.session.post(
                f"{self.base_url}/api/project/create",
                json=project_data,
                headers=headers
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    project_id = data["id"]
                    print(f"✅ 项目创建成功: {data['name']} (ID: {project_id})")
                    return project_id
                else:
                    error_data = await response.json()
                    print(f"❌ 项目创建失败: {error_data}")
                    return 0
        except Exception as e:
            print(f"❌ 项目创建异常: {e}")
            return 0
    
    async def test_literature_collection(self, project_id: int) -> bool:
        """测试文献采集"""
        try:
            collection_data = {
                "project_id": project_id,
                "keywords": ["BNS", "boron nitride nanosheets"],
                "max_count": 50,  # 测试用少量文献
                "sources": ["semantic_scholar"]
            }
            
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            
            async with self.session.post(
                f"{self.base_url}/api/literature/collect",
                json=collection_data,
                headers=headers
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    task_id = data["task_id"]
                    print(f"✅ 文献采集任务启动成功: Task ID {task_id}")
                    
                    # 等待任务完成（简化测试）
                    await asyncio.sleep(10)
                    return True
                else:
                    error_data = await response.json()
                    print(f"❌ 文献采集失败: {error_data}")
                    return False
        except Exception as e:
            print(f"❌ 文献采集异常: {e}")
            return False
    
    async def test_question_answering(self, project_id: int) -> bool:
        """测试智能问答"""
        try:
            question_data = {
                "project_id": project_id,
                "question": "氮化硼纳米片的主要制备方法有哪些？",
                "use_main_experience": True
            }
            
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            
            async with self.session.post(
                f"{self.base_url}/api/analysis/ask-question",
                json=question_data,
                headers=headers
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    print(f"✅ 智能问答成功")
                    print(f"   回答长度: {len(data['answer'])} 字符")
                    print(f"   置信度: {data['confidence']:.2f}")
                    return True
                else:
                    error_data = await response.json()
                    print(f"❌ 智能问答失败: {error_data}")
                    return False
        except Exception as e:
            print(f"❌ 问答测试异常: {e}")
            return False
    
    async def run_all_tests(self):
        """运行所有测试"""
        print("🧪 开始系统功能测试...\n")
        
        test_results = []
        
        # 1. 健康检查
        print("1️⃣ 测试系统健康状态")
        health_ok = await self.test_health_check()
        test_results.append(("系统健康检查", health_ok))
        print()
        
        if not health_ok:
            print("❌ 系统健康检查失败，停止后续测试")
            return
        
        # 2. 用户注册
        print("2️⃣ 测试用户注册")
        register_ok = await self.test_user_registration()
        test_results.append(("用户注册", register_ok))
        print()
        
        if not register_ok:
            print("❌ 用户注册失败，停止后续测试")
            return
        
        # 3. 项目创建
        print("3️⃣ 测试项目创建")
        project_id = await self.test_project_creation()
        project_ok = project_id > 0
        test_results.append(("项目创建", project_ok))
        print()
        
        if not project_ok:
            print("❌ 项目创建失败，停止后续测试")
            return
        
        # 4. 文献采集（简化测试）
        print("4️⃣ 测试文献采集")
        collection_ok = await self.test_literature_collection(project_id)
        test_results.append(("文献采集", collection_ok))
        print()
        
        # 5. 智能问答（可能失败，因为需要处理时间）
        print("5️⃣ 测试智能问答")
        qa_ok = await self.test_question_answering(project_id)
        test_results.append(("智能问答", qa_ok))
        print()
        
        # 显示测试结果
        print("📊 测试结果总结:")
        print("=" * 50)
        
        passed = 0
        total = len(test_results)
        
        for test_name, result in test_results:
            status = "✅ 通过" if result else "❌ 失败"
            print(f"{test_name:<20} {status}")
            if result:
                passed += 1
        
        print("=" * 50)
        print(f"总计: {passed}/{total} 项测试通过")
        
        if passed == total:
            print("🎉 所有核心功能测试通过！系统运行正常。")
        elif passed >= total * 0.8:
            print("⚠️  大部分功能正常，部分功能可能需要更多时间初始化。")
        else:
            print("❌ 多项功能测试失败，请检查系统配置和日志。")

async def main():
    """主测试函数"""
    print("🔬 科研文献智能分析平台 - 系统测试")
    print("=" * 60)
    print()
    
    async with SystemTester() as tester:
        await tester.run_all_tests()

if __name__ == "__main__":
    asyncio.run(main())