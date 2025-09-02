#!/usr/bin/env python3
"""
科研文献智能分析平台 - 完整系统功能测试
测试所有新增功能和商业化特性
"""

import asyncio
import json
import time
import os
import sys
from datetime import datetime
from typing import Dict, List, Any
import aiohttp
from loguru import logger

# 配置日志
logger.add("system_test.log", rotation="10 MB", level="INFO")

class ComprehensiveSystemTest:
    """完整系统测试"""
    
    def __init__(self, base_url: str = "http://localhost:8000"):
        self.base_url = base_url
        self.session = None
        self.test_results = {
            "start_time": datetime.now().isoformat(),
            "tests": {},
            "summary": {}
        }
        
        # 测试用户信息
        self.test_users = {
            "free_user": {
                "email": "free_test@example.com",
                "password": "test123456",
                "username": "free_test_user",
                "full_name": "免费用户测试",
                "membership_type": "free"
            },
            "premium_user": {
                "email": "premium_test@example.com", 
                "password": "test123456",
                "username": "premium_test_user",
                "full_name": "专业用户测试",
                "membership_type": "premium"
            }
        }
        
        # 测试项目配置
        self.test_projects = {
            "bnns_research": {
                "name": "氮化硼纳米片制备研究",
                "description": "研究氮化硼纳米片的制备工艺和性能优化",
                "keywords": ["氮化硼", "纳米片", "BNS", "制备", "球磨法"],
                "research_direction": "材料科学 > 纳米材料 > 二维材料",
                "research_categories": ["材料科学", "纳米材料", "二维材料"]
            }
        }
    
    async def run_all_tests(self):
        """运行所有测试"""
        logger.info("开始完整系统功能测试")
        
        try:
            # 初始化HTTP会话
            self.session = aiohttp.ClientSession()
            
            # 测试模块列表
            test_modules = [
                ("系统健康检查", self.test_system_health),
                ("用户认证系统", self.test_authentication_system),
                ("会员服务系统", self.test_membership_system),
                ("研究方向确定", self.test_research_direction_determination),
                ("文献采集系统", self.test_literature_collection_system),
                ("轻结构化处理", self.test_lightweight_structuring),
                ("经验增强系统", self.test_experience_enhancement_system),
                ("实验设计功能", self.test_experiment_design_features),
                ("创新发现功能", self.test_innovation_discovery),
                ("数据资产管理", self.test_data_asset_management),
                ("用户体验功能", self.test_user_experience_features),
                ("性能和并发", self.test_performance_and_concurrency)
            ]
            
            # 逐个执行测试
            for test_name, test_func in test_modules:
                logger.info(f"开始测试: {test_name}")
                start_time = time.time()
                
                try:
                    result = await test_func()
                    duration = time.time() - start_time
                    
                    self.test_results["tests"][test_name] = {
                        "status": "passed" if result.get("success", False) else "failed",
                        "duration": duration,
                        "details": result,
                        "timestamp": datetime.now().isoformat()
                    }
                    
                    if result.get("success", False):
                        logger.success(f"✅ {test_name} - 测试通过 ({duration:.2f}s)")
                    else:
                        logger.error(f"❌ {test_name} - 测试失败: {result.get('error', '未知错误')}")
                        
                except Exception as e:
                    duration = time.time() - start_time
                    logger.error(f"❌ {test_name} - 测试异常: {str(e)}")
                    
                    self.test_results["tests"][test_name] = {
                        "status": "error",
                        "duration": duration,
                        "error": str(e),
                        "timestamp": datetime.now().isoformat()
                    }
                
                # 短暂休息避免过载
                await asyncio.sleep(1)
            
            # 生成测试总结
            await self.generate_test_summary()
            
        finally:
            if self.session:
                await self.session.close()
    
    async def test_system_health(self) -> Dict:
        """测试系统健康状态"""
        try:
            # 测试API健康检查
            async with self.session.get(f"{self.base_url}/health") as response:
                if response.status == 200:
                    health_data = await response.json()
                    return {
                        "success": True,
                        "api_status": "healthy",
                        "version": health_data.get("version"),
                        "response_time": response.headers.get("X-Response-Time")
                    }
                else:
                    return {"success": False, "error": f"API健康检查失败: {response.status}"}
                    
        except Exception as e:
            return {"success": False, "error": f"健康检查异常: {str(e)}"}
    
    async def test_authentication_system(self) -> Dict:
        """测试用户认证系统"""
        try:
            results = {}
            
            # 测试用户注册
            for user_type, user_data in self.test_users.items():
                # 尝试注册
                register_data = {
                    "email": user_data["email"],
                    "username": user_data["username"],
                    "password": user_data["password"],
                    "full_name": user_data["full_name"]
                }
                
                async with self.session.post(
                    f"{self.base_url}/api/auth/register",
                    json=register_data
                ) as response:
                    if response.status in [200, 201]:
                        register_result = await response.json()
                        results[f"{user_type}_register"] = "success"
                    elif response.status == 400:
                        # 用户可能已存在
                        results[f"{user_type}_register"] = "user_exists"
                    else:
                        results[f"{user_type}_register"] = f"failed_{response.status}"
                
                # 测试登录
                login_data = {
                    "username": user_data["username"],
                    "password": user_data["password"]
                }
                
                async with self.session.post(
                    f"{self.base_url}/api/auth/login",
                    data=login_data
                ) as response:
                    if response.status == 200:
                        login_result = await response.json()
                        results[f"{user_type}_login"] = "success"
                        results[f"{user_type}_token"] = login_result.get("access_token")
                    else:
                        results[f"{user_type}_login"] = f"failed_{response.status}"
            
            success_count = sum(1 for v in results.values() if v == "success")
            total_tests = len([k for k in results.keys() if not k.endswith("_token")])
            
            return {
                "success": success_count >= total_tests * 0.8,  # 80%成功率
                "results": results,
                "success_rate": success_count / total_tests if total_tests > 0 else 0
            }
            
        except Exception as e:
            return {"success": False, "error": f"认证测试异常: {str(e)}"}
    
    async def test_membership_system(self) -> Dict:
        """测试会员服务系统"""
        try:
            # 使用免费用户token进行测试
            token = self.test_results["tests"].get("用户认证系统", {}).get("details", {}).get("results", {}).get("free_user_token")
            
            if not token:
                return {"success": False, "error": "缺少认证token"}
            
            headers = {"Authorization": f"Bearer {token}"}
            results = {}
            
            # 测试使用限制检查
            async with self.session.post(
                f"{self.base_url}/api/user/check-limits",
                json={"action_type": "literature_collection", "requested_amount": 600},
                headers=headers
            ) as response:
                if response.status == 200:
                    limit_data = await response.json()
                    results["limit_check"] = limit_data.get("allowed", False)
                else:
                    results["limit_check"] = False
            
            # 测试使用统计获取
            async with self.session.get(
                f"{self.base_url}/api/user/usage-statistics",
                headers=headers
            ) as response:
                if response.status == 200:
                    stats_data = await response.json()
                    results["usage_stats"] = "success"
                    results["membership_type"] = stats_data.get("membership_info", {}).get("type")
                else:
                    results["usage_stats"] = "failed"
            
            # 测试升级建议
            async with self.session.get(
                f"{self.base_url}/api/user/upgrade-suggestions",
                headers=headers
            ) as response:
                if response.status == 200:
                    upgrade_data = await response.json()
                    results["upgrade_suggestions"] = "success"
                else:
                    results["upgrade_suggestions"] = "failed"
            
            success_count = sum(1 for v in results.values() if v in ["success", True])
            
            return {
                "success": success_count >= 2,
                "results": results,
                "membership_features_tested": len(results)
            }
            
        except Exception as e:
            return {"success": False, "error": f"会员系统测试异常: {str(e)}"}
    
    async def test_research_direction_determination(self) -> Dict:
        """测试研究方向确定功能"""
        try:
            token = self.test_results["tests"].get("用户认证系统", {}).get("details", {}).get("results", {}).get("free_user_token")
            if not token:
                return {"success": False, "error": "缺少认证token"}
            
            headers = {"Authorization": f"Bearer {token}"}
            results = {}
            
            # 测试交互式确定
            async with self.session.post(
                f"{self.base_url}/api/research-direction/interactive",
                json={
                    "initial_input": "我想研究氮化硼纳米片的制备方法优化",
                    "conversation_history": []
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    interactive_result = await response.json()
                    results["interactive_determination"] = interactive_result.get("success", False)
                else:
                    results["interactive_determination"] = False
            
            # 测试学科菜单
            async with self.session.post(
                f"{self.base_url}/api/research-direction/discipline-menu",
                json={"selected_path": []},
                headers=headers
            ) as response:
                if response.status == 200:
                    menu_result = await response.json()
                    results["discipline_menu"] = menu_result.get("success", False)
                    results["menu_options_count"] = len(menu_result.get("options", []))
                else:
                    results["discipline_menu"] = False
            
            # 测试研究方向建议
            async with self.session.post(
                f"{self.base_url}/api/research-direction/suggestions",
                json={
                    "keywords": ["氮化硼", "纳米片"],
                    "research_field": "材料科学"
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    suggestions_result = await response.json()
                    results["direction_suggestions"] = suggestions_result.get("success", False)
                else:
                    results["direction_suggestions"] = False
            
            success_count = sum(1 for v in results.values() if v)
            
            return {
                "success": success_count >= 2,
                "results": results,
                "features_tested": len(results)
            }
            
        except Exception as e:
            return {"success": False, "error": f"研究方向确定测试异常: {str(e)}"}
    
    async def test_literature_collection_system(self) -> Dict:
        """测试文献采集系统"""
        try:
            token = self.test_results["tests"].get("用户认证系统", {}).get("details", {}).get("results", {}).get("free_user_token")
            if not token:
                return {"success": False, "error": "缺少认证token"}
            
            headers = {"Authorization": f"Bearer {token}"}
            results = {}
            
            # 首先创建测试项目
            project_data = self.test_projects["bnns_research"]
            async with self.session.post(
                f"{self.base_url}/api/project/projects",
                json=project_data,
                headers=headers
            ) as response:
                if response.status in [200, 201]:
                    project_result = await response.json()
                    project_id = project_result.get("id")
                    results["project_creation"] = True
                else:
                    return {"success": False, "error": "无法创建测试项目"}
            
            # 测试文献采集
            collection_data = {
                "keywords": ["氮化硼", "BNS"],
                "max_count": 50,  # 小量测试
                "enable_ai_screening": True
            }
            
            async with self.session.post(
                f"{self.base_url}/api/literature/projects/{project_id}/collect",
                json=collection_data,
                headers=headers
            ) as response:
                if response.status == 200:
                    collection_result = await response.json()
                    results["literature_collection"] = collection_result.get("success", False)
                    results["collected_count"] = collection_result.get("statistics", {}).get("final_count", 0)
                else:
                    results["literature_collection"] = False
            
            # 测试文献源多样性
            async with self.session.get(
                f"{self.base_url}/api/literature/projects/{project_id}/sources",
                headers=headers
            ) as response:
                if response.status == 200:
                    sources_result = await response.json()
                    results["multiple_sources"] = len(sources_result.get("available_sources", [])) >= 3
                else:
                    results["multiple_sources"] = False
            
            success_count = sum(1 for v in results.values() if v)
            
            return {
                "success": success_count >= 2,
                "results": results,
                "project_id": project_id
            }
            
        except Exception as e:
            return {"success": False, "error": f"文献采集测试异常: {str(e)}"}
    
    async def test_lightweight_structuring(self) -> Dict:
        """测试轻结构化处理"""
        try:
            # 获取之前创建的项目ID
            literature_test = self.test_results["tests"].get("文献采集系统", {}).get("details", {})
            project_id = literature_test.get("project_id")
            
            if not project_id:
                return {"success": False, "error": "缺少测试项目"}
            
            token = self.test_results["tests"].get("用户认证系统", {}).get("details", {}).get("results", {}).get("free_user_token")
            headers = {"Authorization": f"Bearer {token}"}
            results = {}
            
            # 测试自动模板生成
            async with self.session.post(
                f"{self.base_url}/api/literature/projects/{project_id}/generate-template",
                json={},
                headers=headers
            ) as response:
                if response.status == 200:
                    template_result = await response.json()
                    results["template_generation"] = template_result.get("success", False)
                else:
                    results["template_generation"] = False
            
            # 测试并行提取
            async with self.session.post(
                f"{self.base_url}/api/literature/projects/{project_id}/parallel-extract",
                json={"max_literature": 20},
                headers=headers
            ) as response:
                if response.status == 200:
                    extract_result = await response.json()
                    results["parallel_extraction"] = extract_result.get("success", False)
                    results["extraction_success_rate"] = extract_result.get("statistics", {}).get("success_rate", 0)
                else:
                    results["parallel_extraction"] = False
            
            # 测试版权合规检查
            async with self.session.post(
                f"{self.base_url}/api/literature/compliance-check",
                json={
                    "original_text": "这是原始文献内容示例",
                    "extracted_text": "这是提取的总结内容"
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    compliance_result = await response.json()
                    results["copyright_compliance"] = compliance_result.get("compliant", False)
                else:
                    results["copyright_compliance"] = False
            
            success_count = sum(1 for v in results.values() if v)
            
            return {
                "success": success_count >= 2,
                "results": results
            }
            
        except Exception as e:
            return {"success": False, "error": f"轻结构化测试异常: {str(e)}"}
    
    async def test_experience_enhancement_system(self) -> Dict:
        """测试经验增强系统"""
        try:
            literature_test = self.test_results["tests"].get("文献采集系统", {}).get("details", {})
            project_id = literature_test.get("project_id")
            
            if not project_id:
                return {"success": False, "error": "缺少测试项目"}
            
            token = self.test_results["tests"].get("用户认证系统", {}).get("details", {}).get("results", {}).get("free_user_token")
            headers = {"Authorization": f"Bearer {token}"}
            results = {}
            
            # 测试主经验创建
            async with self.session.post(
                f"{self.base_url}/api/analysis/projects/{project_id}/create-main-experiences",
                json={},
                headers=headers
            ) as response:
                if response.status == 200:
                    main_exp_result = await response.json()
                    results["main_experience_creation"] = main_exp_result.get("success", False)
                    results["main_experiences_count"] = main_exp_result.get("main_experiences_count", 0)
                else:
                    results["main_experience_creation"] = False
            
            # 测试针对性经验增强
            async with self.session.post(
                f"{self.base_url}/api/analysis/projects/{project_id}/targeted-enhancement",
                json={
                    "research_question": "如何优化氮化硼纳米片的制备工艺以获得更小的尺寸？"
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    enhancement_result = await response.json()
                    results["targeted_enhancement"] = enhancement_result.get("success", False)
                    results["enhancement_rounds"] = enhancement_result.get("total_rounds", 0)
                else:
                    results["targeted_enhancement"] = False
            
            # 测试动态停止机制
            results["dynamic_stopping"] = results.get("enhancement_rounds", 0) > 0 and results.get("enhancement_rounds", 0) < 20
            
            success_count = sum(1 for v in results.values() if v)
            
            return {
                "success": success_count >= 2,
                "results": results
            }
            
        except Exception as e:
            return {"success": False, "error": f"经验增强测试异常: {str(e)}"}
    
    async def test_experiment_design_features(self) -> Dict:
        """测试实验设计功能"""
        try:
            literature_test = self.test_results["tests"].get("文献采集系统", {}).get("details", {})
            project_id = literature_test.get("project_id")
            
            if not project_id:
                return {"success": False, "error": "缺少测试项目"}
            
            token = self.test_results["tests"].get("用户认证系统", {}).get("details", {}).get("results", {}).get("free_user_token")
            headers = {"Authorization": f"Bearer {token}"}
            results = {}
            
            # 测试实验方案设计
            async with self.session.post(
                f"{self.base_url}/api/experiment-design/projects/{project_id}/design",
                json={
                    "research_question": "如何通过球磨法制备更小尺寸的氮化硼纳米片？",
                    "experiment_type": "材料制备",
                    "use_main_experience": True
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    design_result = await response.json()
                    results["experiment_design"] = design_result.get("success", False)
                    results["scheme_sections"] = len(design_result.get("detailed_scheme", {}).get("detailed_sections", {}))
                else:
                    results["experiment_design"] = False
            
            # 测试参数优化
            if results.get("experiment_design"):
                async with self.session.post(
                    f"{self.base_url}/api/experiment-design/projects/{project_id}/optimize",
                    json={
                        "base_scheme": {"test": "scheme"},
                        "optimization_objectives": ["提高产率", "减小粒径"],
                        "constraints": {"temperature": "< 800°C", "time": "< 4小时"}
                    },
                    headers=headers
                ) as response:
                    if response.status == 200:
                        optimization_result = await response.json()
                        results["parameter_optimization"] = optimization_result.get("success", False)
                        results["estimated_experiments"] = optimization_result.get("estimated_experiments", 0)
                    else:
                        results["parameter_optimization"] = False
            
            # 测试操作规程生成
            async with self.session.post(
                f"{self.base_url}/api/experiment-design/protocol",
                json={
                    "experiment_scheme": {"test": "scheme"},
                    "detail_level": "detailed"
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    protocol_result = await response.json()
                    results["protocol_generation"] = protocol_result.get("success", False)
                else:
                    results["protocol_generation"] = False
            
            success_count = sum(1 for v in results.values() if v)
            
            return {
                "success": success_count >= 2,
                "results": results
            }
            
        except Exception as e:
            return {"success": False, "error": f"实验设计测试异常: {str(e)}"}
    
    async def test_innovation_discovery(self) -> Dict:
        """测试创新发现功能"""
        try:
            literature_test = self.test_results["tests"].get("文献采集系统", {}).get("details", {})
            project_id = literature_test.get("project_id")
            
            if not project_id:
                return {"success": False, "error": "缺少测试项目"}
            
            token = self.test_results["tests"].get("用户认证系统", {}).get("details", {}).get("results", {}).get("free_user_token")
            headers = {"Authorization": f"Bearer {token}"}
            results = {}
            
            # 测试创新机会发现
            async with self.session.post(
                f"{self.base_url}/api/analysis/projects/{project_id}/discover-opportunities",
                json={
                    "analysis_scope": "focused",
                    "innovation_focus": ["方法创新", "应用创新"]
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    discovery_result = await response.json()
                    results["opportunity_discovery"] = discovery_result.get("success", False)
                    results["opportunities_found"] = len(discovery_result.get("innovation_opportunities", {}).get("innovation_opportunities", []))
                else:
                    results["opportunity_discovery"] = False
            
            # 测试研究提案生成
            async with self.session.post(
                f"{self.base_url}/api/analysis/projects/{project_id}/generate-proposals",
                json={
                    "innovation_opportunities": {"ranked_opportunities": [{"test": "opportunity"}]},
                    "proposal_count": 2,
                    "detail_level": "detailed"
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    proposals_result = await response.json()
                    results["proposal_generation"] = proposals_result.get("success", False)
                    results["proposals_count"] = len(proposals_result.get("proposals", []))
                else:
                    results["proposal_generation"] = False
            
            # 测试可行性分析
            async with self.session.post(
                f"{self.base_url}/api/analysis/feasibility-analysis",
                json={
                    "innovation_idea": {
                        "title": "新型制备方法",
                        "description": "结合球磨和超声的复合制备方法"
                    },
                    "analysis_criteria": ["技术可行性", "资源可行性"]
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    feasibility_result = await response.json()
                    results["feasibility_analysis"] = feasibility_result.get("success", False)
                else:
                    results["feasibility_analysis"] = False
            
            success_count = sum(1 for v in results.values() if v)
            
            return {
                "success": success_count >= 1,  # 至少一个功能工作
                "results": results
            }
            
        except Exception as e:
            return {"success": False, "error": f"创新发现测试异常: {str(e)}"}
    
    async def test_data_asset_management(self) -> Dict:
        """测试数据资产管理"""
        try:
            token = self.test_results["tests"].get("用户认证系统", {}).get("details", {}).get("results", {}).get("free_user_token")
            headers = {"Authorization": f"Bearer {token}"}
            results = {}
            
            # 测试通用知识库构建
            async with self.session.post(
                f"{self.base_url}/api/data-assets/build-knowledge-base",
                json={
                    "scope": "platform_wide",
                    "min_quality_score": 7.0
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    kb_result = await response.json()
                    results["knowledge_base_building"] = kb_result.get("success", False)
                else:
                    results["knowledge_base_building"] = False
            
            # 测试知识复用查找
            async with self.session.post(
                f"{self.base_url}/api/data-assets/find-reusable",
                json={
                    "research_context": {
                        "description": "氮化硼纳米片制备研究",
                        "keywords": ["氮化硼", "制备"]
                    },
                    "similarity_threshold": 0.7
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    reuse_result = await response.json()
                    results["knowledge_reuse"] = reuse_result.get("success", False)
                    results["reusable_assets"] = len(reuse_result.get("similar_assets", []))
                else:
                    results["knowledge_reuse"] = False
            
            # 测试训练数据准备
            async with self.session.post(
                f"{self.base_url}/api/data-assets/prepare-training-data",
                json={
                    "data_type": "experience_enhancement",
                    "quality_threshold": 7.5,
                    "sample_size": 100
                },
                headers=headers
            ) as response:
                if response.status == 200:
                    training_result = await response.json()
                    results["training_data_preparation"] = training_result.get("success", False)
                    results["training_samples"] = training_result.get("data_info", {}).get("total_samples", 0)
                else:
                    results["training_data_preparation"] = False
            
            success_count = sum(1 for v in results.values() if v)
            
            return {
                "success": success_count >= 1,
                "results": results
            }
            
        except Exception as e:
            return {"success": False, "error": f"数据资产管理测试异常: {str(e)}"}
    
    async def test_user_experience_features(self) -> Dict:
        """测试用户体验功能"""
        try:
            token = self.test_results["tests"].get("用户认证系统", {}).get("details", {}).get("results", {}).get("free_user_token")
            headers = {"Authorization": f"Bearer {token}"}
            results = {}
            
            # 测试进度可视化
            async with self.session.get(
                f"{self.base_url}/api/user/task-statistics",
                headers=headers
            ) as response:
                if response.status == 200:
                    stats_result = await response.json()
                    results["progress_visualization"] = True
                    results["total_tasks"] = stats_result.get("total_tasks", 0)
                else:
                    results["progress_visualization"] = False
            
            # 测试文件上传功能
            # 创建测试文件
            test_file_content = "这是一个测试文档，用于研究氮化硼纳米片的制备方法。"
            
            # 模拟文件上传
            form_data = aiohttp.FormData()
            form_data.add_field('file', test_file_content.encode(), filename='test_document.txt', content_type='text/plain')
            form_data.add_field('analysis_type', 'research_direction')
            
            async with self.session.post(
                f"{self.base_url}/api/research-direction/file-analysis",
                data=form_data,
                headers=headers
            ) as response:
                if response.status == 200:
                    upload_result = await response.json()
                    results["file_upload"] = upload_result.get("success", False)
                else:
                    results["file_upload"] = False
            
            # 测试实时进度更新（WebSocket）
            # 简化测试，检查WebSocket端点是否可用
            try:
                import websockets
                uri = f"ws://localhost:8000/api/ws/progress"
                async with websockets.connect(uri, extra_headers={"Authorization": f"Bearer {token}"}) as websocket:
                    await websocket.send(json.dumps({"type": "subscribe", "user_id": 1}))
                    response = await asyncio.wait_for(websocket.recv(), timeout=2.0)
                    results["realtime_progress"] = True
            except:
                results["realtime_progress"] = False
            
            success_count = sum(1 for v in results.values() if v)
            
            return {
                "success": success_count >= 2,
                "results": results
            }
            
        except Exception as e:
            return {"success": False, "error": f"用户体验测试异常: {str(e)}"}
    
    async def test_performance_and_concurrency(self) -> Dict:
        """测试性能和并发能力"""
        try:
            results = {}
            
            # 测试API响应时间
            start_time = time.time()
            async with self.session.get(f"{self.base_url}/health") as response:
                response_time = time.time() - start_time
                results["api_response_time"] = response_time
                results["fast_response"] = response_time < 1.0
            
            # 测试并发请求处理
            concurrent_requests = 10
            tasks = []
            
            for i in range(concurrent_requests):
                task = self.session.get(f"{self.base_url}/health")
                tasks.append(task)
            
            start_time = time.time()
            responses = await asyncio.gather(*tasks, return_exceptions=True)
            concurrent_time = time.time() - start_time
            
            successful_responses = sum(1 for r in responses if not isinstance(r, Exception) and hasattr(r, 'status') and r.status == 200)
            
            results["concurrent_requests"] = {
                "total_requests": concurrent_requests,
                "successful_requests": successful_responses,
                "success_rate": successful_responses / concurrent_requests,
                "total_time": concurrent_time,
                "avg_time_per_request": concurrent_time / concurrent_requests
            }
            
            results["concurrency_support"] = successful_responses >= concurrent_requests * 0.9
            
            # 关闭响应对象
            for response in responses:
                if hasattr(response, 'close'):
                    response.close()
            
            return {
                "success": results["fast_response"] and results["concurrency_support"],
                "results": results
            }
            
        except Exception as e:
            return {"success": False, "error": f"性能测试异常: {str(e)}"}
    
    async def generate_test_summary(self):
        """生成测试总结"""
        try:
            tests = self.test_results["tests"]
            
            total_tests = len(tests)
            passed_tests = sum(1 for t in tests.values() if t["status"] == "passed")
            failed_tests = sum(1 for t in tests.values() if t["status"] == "failed")
            error_tests = sum(1 for t in tests.values() if t["status"] == "error")
            
            total_duration = sum(t["duration"] for t in tests.values())
            
            summary = {
                "total_tests": total_tests,
                "passed_tests": passed_tests,
                "failed_tests": failed_tests,
                "error_tests": error_tests,
                "success_rate": passed_tests / total_tests if total_tests > 0 else 0,
                "total_duration": total_duration,
                "average_duration": total_duration / total_tests if total_tests > 0 else 0,
                "test_completion_time": datetime.now().isoformat()
            }
            
            # 功能覆盖率评估
            critical_features = [
                "用户认证系统",
                "文献采集系统", 
                "轻结构化处理",
                "经验增强系统",
                "实验设计功能"
            ]
            
            critical_passed = sum(1 for feature in critical_features if tests.get(feature, {}).get("status") == "passed")
            
            summary["critical_features_coverage"] = critical_passed / len(critical_features)
            summary["system_readiness"] = "ready" if summary["critical_features_coverage"] >= 0.8 else "needs_improvement"
            
            self.test_results["summary"] = summary
            
            # 保存测试结果
            with open("comprehensive_test_results.json", "w", encoding="utf-8") as f:
                json.dump(self.test_results, f, ensure_ascii=False, indent=2)
            
            # 输出测试总结
            logger.info("=" * 60)
            logger.info("📊 完整系统测试总结")
            logger.info("=" * 60)
            logger.info(f"总测试数: {total_tests}")
            logger.info(f"通过测试: {passed_tests} ✅")
            logger.info(f"失败测试: {failed_tests} ❌")
            logger.info(f"异常测试: {error_tests} ⚠️")
            logger.info(f"成功率: {summary['success_rate']:.1%}")
            logger.info(f"关键功能覆盖率: {summary['critical_features_coverage']:.1%}")
            logger.info(f"系统就绪状态: {summary['system_readiness']}")
            logger.info(f"总测试时间: {total_duration:.2f}秒")
            logger.info("=" * 60)
            
            if summary["system_readiness"] == "ready":
                logger.success("🎉 系统已就绪，可以进行商业化部署！")
            else:
                logger.warning("⚠️ 系统需要进一步改进才能商业化部署")
            
        except Exception as e:
            logger.error(f"生成测试总结失败: {e}")


async def main():
    """主测试函数"""
    print("🚀 开始完整系统功能测试...")
    print("=" * 60)
    
    tester = ComprehensiveSystemTest()
    await tester.run_all_tests()
    
    print("\n📋 测试完成！查看 comprehensive_test_results.json 获取详细结果")
    print("📋 查看 system_test.log 获取详细日志")


if __name__ == "__main__":
    asyncio.run(main())