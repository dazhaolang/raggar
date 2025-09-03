"""
综合测试套件
涵盖单元测试、集成测试、性能测试和端到端测试
"""

import pytest
import asyncio
import time
from typing import Dict, List
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
import json

from app.services.literature_collector import EnhancedLiteratureCollector
from app.services.experience_engine import EnhancedExperienceEngine
from app.services.ai_service import AIService
from app.core.intelligent_cache import cache_manager
from app.middleware.security_middleware import SecurityValidator, InputSanitizer
from app.services.intelligent_ai_router import IntelligentAIRouter, TaskRequirement, TaskComplexity

# ============================================
# 单元测试
# ============================================

class TestSecurityValidation:
    """安全验证测试"""
    
    def test_email_validation_valid(self):
        """测试有效邮箱验证"""
        result = SecurityValidator.validate_email("test@example.com")
        assert result["valid"] is True
        assert len(result["errors"]) == 0
        assert result["sanitized_email"] == "test@example.com"
    
    def test_email_validation_invalid(self):
        """测试无效邮箱验证"""
        invalid_emails = [
            "",
            "invalid-email",
            "@example.com",
            "test@",
            "test..test@example.com",
            "a" * 250 + "@example.com"
        ]
        
        for email in invalid_emails:
            result = SecurityValidator.validate_email(email)
            assert result["valid"] is False
            assert len(result["errors"]) > 0
    
    def test_password_validation_strong(self):
        """测试强密码验证"""
        strong_password = "MyStr0ng!P@ssw0rd"
        result = SecurityValidator.validate_password(strong_password)
        
        assert result["valid"] is True
        assert result["score"] >= 4
        assert result["strength"] in ["强", "很强"]
    
    def test_password_validation_weak(self):
        """测试弱密码验证"""
        weak_passwords = [
            "",
            "123",
            "password",
            "12345678",
            "abcdefgh",
            "ABCDEFGH"
        ]
        
        for password in weak_passwords:
            result = SecurityValidator.validate_password(password)
            assert result["valid"] is False
            assert result["score"] < 3
    
    def test_input_sanitization(self):
        """测试输入清理"""
        malicious_inputs = [
            "<script>alert('xss')</script>",
            "'; DROP TABLE users; --",
            "javascript:alert(1)",
            "<img src=x onerror=alert(1)>"
        ]
        
        for malicious_input in malicious_inputs:
            sanitized = InputSanitizer.sanitize_html(malicious_input)
            assert "<script>" not in sanitized
            assert "javascript:" not in sanitized
            assert "DROP TABLE" not in InputSanitizer.sanitize_sql(malicious_input)

class TestCacheSystem:
    """缓存系统测试"""
    
    @pytest.mark.asyncio
    async def test_cache_set_get(self):
        """测试缓存设置和获取"""
        test_key = "test_key"
        test_data = {"test": "data", "number": 123}
        
        # 设置缓存
        await cache_manager.set(test_key, test_data, ttl=60)
        
        # 获取缓存
        cached_data = await cache_manager.get(test_key)
        
        assert cached_data == test_data
    
    @pytest.mark.asyncio
    async def test_cache_expiration(self):
        """测试缓存过期"""
        test_key = "expire_test"
        test_data = {"expires": True}
        
        # 设置短期缓存
        await cache_manager.set(test_key, test_data, ttl=1)
        
        # 立即获取应该成功
        cached_data = await cache_manager.get(test_key)
        assert cached_data == test_data
        
        # 等待过期后获取应该失败
        await asyncio.sleep(2)
        expired_data = await cache_manager.get(test_key)
        assert expired_data is None
    
    @pytest.mark.asyncio
    async def test_cache_classification(self):
        """测试缓存分类"""
        # 测试热数据
        await cache_manager.set("user:123", {"hot": "data"})
        
        # 测试温数据  
        await cache_manager.set("literature:456", {"warm": "data"})
        
        # 测试冷数据
        await cache_manager.set("archive:789", {"cold": "data"})
        
        # 验证L1缓存中有热数据
        hot_data = cache_manager.l1_cache.get("user:123")
        assert hot_data is not None

class TestAIRouter:
    """AI路由器测试"""
    
    def test_model_selection_simple_task(self):
        """测试简单任务的模型选择"""
        router = IntelligentAIRouter()
        requirement = TaskRequirement(
            complexity=TaskComplexity.SIMPLE,
            max_budget=0.01,
            quality_threshold=0.7
        )
        
        # 模拟模型选择
        candidates = router._get_candidate_models("simple_qa", requirement)
        assert len(candidates) > 0
        # 简单任务应该优先选择经济模型
        assert any("3.5" in model.value for model in candidates)
    
    def test_model_selection_complex_task(self):
        """测试复杂任务的模型选择"""
        router = IntelligentAIRouter()
        requirement = TaskRequirement(
            complexity=TaskComplexity.COMPLEX,
            quality_threshold=0.9,
            creativity_needed=True,
            reasoning_needed=True
        )
        
        candidates = router._get_candidate_models("innovation_discovery", requirement)
        # 复杂任务应该优先选择高质量模型
        assert any("gpt-4" in model.value for model in candidates)
    
    @pytest.mark.asyncio
    async def test_prompt_engineering(self):
        """测试提示工程"""
        router = IntelligentAIRouter()
        
        base_prompt = "分析这篇文献的价值"
        context = {
            "user_expertise": "高级",
            "research_field": "机器学习"
        }
        
        enhanced_prompt = await router.adaptive_prompt_engineering(
            base_prompt, "literature_screening", context, ModelType.GPT_4
        )
        
        assert len(enhanced_prompt) > len(base_prompt)
        assert "机器学习" in enhanced_prompt
        assert "高级" in enhanced_prompt

# ============================================
# 集成测试
# ============================================

class TestLiteratureWorkflow:
    """文献工作流集成测试"""
    
    @pytest.mark.integration
    @pytest.mark.asyncio
    async def test_complete_literature_workflow(self, client, auth_headers, test_project):
        """测试完整的文献处理工作流"""
        
        # 1. 创建文献采集任务
        response = client.post(
            "/api/literature/collect",
            json={
                "project_id": test_project.id,
                "keywords": ["machine learning", "AI"],
                "max_count": 10
            },
            headers=auth_headers
        )
        assert response.status_code == 200
        task_data = response.json()
        task_id = task_data["task_id"]
        
        # 2. 监控任务进度
        max_wait_time = 60  # 最大等待60秒
        start_time = time.time()
        
        while time.time() - start_time < max_wait_time:
            response = client.get(f"/api/tasks/{task_id}/status", headers=auth_headers)
            assert response.status_code == 200
            
            status_data = response.json()
            if status_data["status"] in ["completed", "failed"]:
                break
            
            await asyncio.sleep(2)
        
        # 3. 验证任务完成
        assert status_data["status"] == "completed"
        assert status_data["progress"] == 100
        
        # 4. 检查文献是否已添加
        response = client.get(f"/api/literature/list/{test_project.id}", headers=auth_headers)
        assert response.status_code == 200
        
        literature_data = response.json()
        assert len(literature_data["literature"]) > 0
    
    @pytest.mark.integration
    def test_batch_operations_workflow(self, client, auth_headers, test_project, test_literature):
        """测试批量操作工作流"""
        
        # 1. 批量标记
        response = client.post(
            "/api/literature/batch-tag",
            json={
                "literature_ids": [test_literature.id],
                "tags": ["test_tag", "integration_test"],
                "action": "add"
            },
            headers=auth_headers
        )
        assert response.status_code == 200
        result = response.json()
        assert result["success"] is True
        assert result["processed_count"] == 1
        
        # 2. 验证标记已添加
        response = client.get(f"/api/literature/{test_literature.id}", headers=auth_headers)
        assert response.status_code == 200
        
        literature_data = response.json()
        assert "test_tag" in literature_data["tags"]
        assert "integration_test" in literature_data["tags"]
        
        # 3. 批量导出
        response = client.post(
            "/api/literature/batch-export",
            json={
                "literature_ids": [test_literature.id],
                "format": "json"
            },
            headers=auth_headers
        )
        assert response.status_code == 200
        export_result = response.json()
        assert export_result["success"] is True
        assert export_result["result"]["content"] is not None

# ============================================
# 性能测试
# ============================================

class TestPerformance:
    """性能测试"""
    
    @pytest.mark.performance
    @pytest.mark.asyncio
    async def test_literature_search_performance(self, client, auth_headers, test_project):
        """测试文献搜索性能"""
        
        # 创建大量测试文献
        literature_data = PerformanceTestHelper.generate_large_dataset(100)
        
        # 批量插入（实际应用中会通过API）
        # 这里简化为直接测试搜索性能
        
        start_time = time.time()
        
        response = client.get(
            f"/api/literature/search/{test_project.id}",
            params={"query": "machine learning", "limit": 50},
            headers=auth_headers
        )
        
        search_time = time.time() - start_time
        
        assert response.status_code == 200
        assert search_time < 2.0  # 搜索应在2秒内完成
        
        search_results = response.json()
        assert len(search_results["results"]) <= 50
    
    @pytest.mark.performance
    @pytest.mark.asyncio
    async def test_ai_processing_performance(self):
        """测试AI处理性能"""
        
        with patch('app.services.ai_service.AsyncOpenAI') as mock_openai:
            # Mock AI响应
            mock_response = MagicMock()
            mock_response.choices[0].message.content = json.dumps({
                "relevance_score": 8.5,
                "confidence": 0.85
            })
            mock_openai.return_value.chat.completions.create.return_value = mock_response
            
            ai_service = AIService()
            
            # 测试批量处理性能
            literature_batch = [
                {"title": f"Test Paper {i}", "abstract": f"Abstract {i}"}
                for i in range(10)
            ]
            
            start_time = time.time()
            
            tasks = [
                ai_service.screen_literature_relevance(lit, ["machine learning"])
                for lit in literature_batch
            ]
            
            results = await asyncio.gather(*tasks)
            
            processing_time = time.time() - start_time
            
            assert len(results) == 10
            assert processing_time < 30  # 10篇文献应在30秒内处理完成
    
    @pytest.mark.performance
    def test_database_query_performance(self, db_session, test_user):
        """测试数据库查询性能"""
        
        # 创建大量测试数据
        projects = []
        for i in range(50):
            project = Project(
                name=f"Project {i}",
                description=f"Description {i}",
                owner_id=test_user.id
            )
            projects.append(project)
        
        db_session.add_all(projects)
        db_session.commit()
        
        # 测试查询性能
        start_time = time.time()
        
        result = db_session.query(Project).filter(
            Project.owner_id == test_user.id
        ).order_by(Project.created_at.desc()).limit(20).all()
        
        query_time = time.time() - start_time
        
        assert len(result) == 20
        assert query_time < 0.1  # 查询应在100ms内完成

# ============================================
# 端到端测试
# ============================================

class TestEndToEnd:
    """端到端测试"""
    
    @pytest.mark.e2e
    @pytest.mark.slow
    def test_user_registration_to_analysis_workflow(self, client):
        """测试从用户注册到分析的完整流程"""
        
        # 1. 用户注册
        registration_data = {
            "email": "e2e_test@example.com",
            "username": "e2e_testuser",
            "password": "E2eTest123!",
            "full_name": "E2E Test User",
            "institution": "Test University",
            "research_field": "Computer Science"
        }
        
        response = client.post("/api/auth/register", json=registration_data)
        assert response.status_code == 200
        
        auth_data = response.json()
        auth_headers = {"Authorization": f"Bearer {auth_data['access_token']}"}
        
        # 2. 创建项目
        project_data = {
            "name": "E2E Test Project",
            "description": "End-to-end test project",
            "research_field": "Machine Learning",
            "keywords": ["AI", "automation"]
        }
        
        response = client.post("/api/project/create", json=project_data, headers=auth_headers)
        assert response.status_code == 200
        
        project = response.json()
        project_id = project["id"]
        
        # 3. 上传文献
        literature_data = {
            "title": "Test Literature for E2E",
            "authors": ["E2E Author"],
            "abstract": "This is an end-to-end test literature abstract.",
            "publication_year": 2023,
            "journal": "E2E Journal",
            "project_id": project_id,
            "keywords": ["test", "e2e", "automation"]
        }
        
        response = client.post("/api/literature/create", json=literature_data, headers=auth_headers)
        assert response.status_code == 200
        
        literature = response.json()
        literature_id = literature["id"]
        
        # 4. 执行AI分析
        analysis_request = {
            "project_id": project_id,
            "question": "这篇文献的主要贡献是什么？",
            "analysis_type": "summary"
        }
        
        response = client.post("/api/analysis/ask", json=analysis_request, headers=auth_headers)
        assert response.status_code == 200
        
        analysis_result = response.json()
        assert "answer" in analysis_result
        assert len(analysis_result["answer"]) > 50
        
        # 5. 检查用户统计
        response = client.get("/api/user/stats", headers=auth_headers)
        assert response.status_code == 200
        
        stats = response.json()
        assert stats["project_count"] >= 1
        assert stats["literature_count"] >= 1
    
    @pytest.mark.e2e
    def test_collaboration_workflow(self, client):
        """测试协作功能端到端流程"""
        
        # 创建两个用户
        user1_data = TestDataFactory.create_user_data(
            email="collab1@example.com",
            username="collab1"
        )
        user2_data = TestDataFactory.create_user_data(
            email="collab2@example.com", 
            username="collab2"
        )
        
        # 注册用户1
        response1 = client.post("/api/auth/register", json=user1_data)
        assert response1.status_code == 200
        user1_auth = {"Authorization": f"Bearer {response1.json()['access_token']}"}
        
        # 注册用户2
        response2 = client.post("/api/auth/register", json=user2_data)
        assert response2.status_code == 200
        user2_auth = {"Authorization": f"Bearer {response2.json()['access_token']}"}
        
        # 用户1创建项目
        project_data = TestDataFactory.create_project_data(name="Collaboration Test Project")
        response = client.post("/api/project/create", json=project_data, headers=user1_auth)
        assert response.status_code == 200
        project_id = response.json()["id"]
        
        # 用户1邀请用户2协作
        invite_data = {
            "project_id": project_id,
            "email": "collab2@example.com",
            "role": "collaborator"
        }
        
        response = client.post("/api/collaboration/invite", json=invite_data, headers=user1_auth)
        assert response.status_code == 200
        
        # 用户2接受邀请
        invite_id = response.json()["invite_id"]
        response = client.post(f"/api/collaboration/accept/{invite_id}", headers=user2_auth)
        assert response.status_code == 200
        
        # 验证用户2可以访问项目
        response = client.get(f"/api/project/{project_id}", headers=user2_auth)
        assert response.status_code == 200

# ============================================
# 压力测试
# ============================================

class TestStress:
    """压力测试"""
    
    @pytest.mark.performance
    @pytest.mark.slow
    def test_concurrent_user_simulation(self, client):
        """模拟并发用户压力测试"""
        
        async def simulate_user_session():
            """模拟单个用户会话"""
            # 注册用户
            user_data = TestDataFactory.create_user_data(
                email=f"stress_test_{int(time.time() * 1000000)}@example.com",
                username=f"stress_user_{int(time.time() * 1000000)}"
            )
            
            response = client.post("/api/auth/register", json=user_data)
            if response.status_code != 200:
                return False
            
            auth_headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
            
            # 创建项目
            project_data = TestDataFactory.create_project_data()
            response = client.post("/api/project/create", json=project_data, headers=auth_headers)
            if response.status_code != 200:
                return False
            
            # 添加文献
            literature_data = TestDataFactory.create_literature_data()
            response = client.post("/api/literature/create", json=literature_data, headers=auth_headers)
            
            return response.status_code == 200
        
        # 并发执行多个用户会话
        concurrent_users = 20
        tasks = [simulate_user_session() for _ in range(concurrent_users)]
        
        start_time = time.time()
        results = await asyncio.gather(*tasks, return_exceptions=True)
        total_time = time.time() - start_time
        
        # 统计成功率
        successful_sessions = sum(1 for result in results if result is True)
        success_rate = successful_sessions / concurrent_users
        
        assert success_rate >= 0.8  # 至少80%的会话应该成功
        assert total_time < 30  # 总时间应在30秒内
        
        logger.info(f"并发压力测试完成: {concurrent_users}用户, 成功率: {success_rate:.2%}, 总时间: {total_time:.2f}s")

# ============================================
# API测试
# ============================================

class TestAPIEndpoints:
    """API端点测试"""
    
    def test_health_check(self, client):
        """测试健康检查端点"""
        response = client.get("/health")
        assert response.status_code == 200
        
        health_data = response.json()
        assert "status" in health_data
        assert health_data["status"] in ["healthy", "degraded"]
    
    def test_api_documentation(self, client):
        """测试API文档可访问性"""
        response = client.get("/api/docs")
        assert response.status_code == 200
    
    def test_cors_headers(self, client):
        """测试CORS头部"""
        response = client.options("/api/user/profile")
        assert "Access-Control-Allow-Origin" in response.headers
        assert "Access-Control-Allow-Methods" in response.headers
    
    def test_security_headers(self, client):
        """测试安全头部"""
        response = client.get("/")
        
        security_headers = [
            "X-Content-Type-Options",
            "X-Frame-Options", 
            "X-XSS-Protection"
        ]
        
        for header in security_headers:
            assert header in response.headers

# ============================================
# 错误处理测试
# ============================================

class TestErrorHandling:
    """错误处理测试"""
    
    def test_invalid_json_request(self, client):
        """测试无效JSON请求"""
        response = client.post(
            "/api/auth/login",
            data="invalid json data",
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 422
    
    def test_missing_required_fields(self, client):
        """测试缺少必需字段"""
        response = client.post(
            "/api/auth/register",
            json={"email": "test@example.com"}  # 缺少password等字段
        )
        assert response.status_code == 422
    
    def test_unauthorized_access(self, client):
        """测试未授权访问"""
        response = client.get("/api/user/profile")
        assert response.status_code == 401
    
    def test_not_found_resources(self, client, auth_headers):
        """测试资源不存在"""
        response = client.get("/api/project/99999", headers=auth_headers)
        assert response.status_code == 404

# 运行测试的辅助函数
async def run_test_suite():
    """运行完整测试套件"""
    import subprocess
    import sys
    
    # 单元测试
    result = subprocess.run([
        sys.executable, "-m", "pytest", 
        "tests/", "-v", 
        "--cov=app", 
        "--cov-report=html",
        "--cov-report=term-missing",
        "-m", "unit"
    ], capture_output=True, text=True)
    
    print("单元测试结果:")
    print(result.stdout)
    
    # 集成测试
    result = subprocess.run([
        sys.executable, "-m", "pytest", 
        "tests/", "-v", 
        "-m", "integration"
    ], capture_output=True, text=True)
    
    print("集成测试结果:")
    print(result.stdout)
    
    # 性能测试
    result = subprocess.run([
        sys.executable, "-m", "pytest", 
        "tests/", "-v", 
        "-m", "performance"
    ], capture_output=True, text=True)
    
    print("性能测试结果:")
    print(result.stdout)

if __name__ == "__main__":
    asyncio.run(run_test_suite())