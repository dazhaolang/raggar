"""
测试配置文件
提供测试数据库、Mock对象和测试工具
"""

import pytest
import asyncio
from typing import Generator, AsyncGenerator
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import redis
from unittest.mock import AsyncMock, MagicMock

from app.main import app
from app.core.database import get_db, Base
from app.core.config import settings
from app.models.user import User, UserMembership, MembershipType
from app.models.project import Project
from app.models.literature import Literature
from app.core.security import get_password_hash

# 测试数据库配置
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="session")
def event_loop():
    """创建事件循环"""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest.fixture(scope="function")
def db_session():
    """创建测试数据库会话"""
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

@pytest.fixture(scope="function")
def client(db_session):
    """创建测试客户端"""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    
    app.dependency_overrides[get_db] = override_get_db
    
    with TestClient(app) as test_client:
        yield test_client
    
    app.dependency_overrides.clear()

@pytest.fixture
def test_user(db_session):
    """创建测试用户"""
    user = User(
        email="test@example.com",
        username="testuser",
        hashed_password=get_password_hash("testpass123"),
        full_name="Test User",
        institution="Test University",
        research_field="Computer Science"
    )
    db_session.add(user)
    db_session.flush()
    
    # 创建会员信息
    membership = UserMembership(
        user_id=user.id,
        membership_type=MembershipType.PREMIUM
    )
    db_session.add(membership)
    db_session.commit()
    db_session.refresh(user)
    
    return user

@pytest.fixture
def test_project(db_session, test_user):
    """创建测试项目"""
    project = Project(
        name="Test Project",
        description="A test research project",
        research_field="Machine Learning",
        owner_id=test_user.id,
        status="active"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)
    
    return project

@pytest.fixture
def test_literature(db_session, test_project):
    """创建测试文献"""
    literature = Literature(
        title="Test Literature",
        authors=["Author 1", "Author 2"],
        abstract="This is a test abstract for testing purposes.",
        publication_year=2023,
        journal="Test Journal",
        doi="10.1000/test.doi",
        project_id=test_project.id,
        status="processed",
        relevance_score=8.5
    )
    db_session.add(literature)
    db_session.commit()
    db_session.refresh(literature)
    
    return literature

@pytest.fixture
def auth_headers(test_user):
    """创建认证头部"""
    from app.core.security import create_access_token
    from datetime import timedelta
    
    access_token = create_access_token(
        data={"sub": str(test_user.id)},
        expires_delta=timedelta(minutes=30)
    )
    
    return {"Authorization": f"Bearer {access_token}"}

@pytest.fixture
def mock_openai_client():
    """Mock OpenAI客户端"""
    mock_client = AsyncMock()
    
    # Mock chat completion response
    mock_response = MagicMock()
    mock_response.choices = [MagicMock()]
    mock_response.choices[0].message.content = json.dumps({
        "relevance_score": 8.5,
        "dimension_scores": {
            "title_relevance": 9.0,
            "abstract_relevance": 8.0,
            "method_relevance": 8.5,
            "application_relevance": 8.0
        },
        "recommendation": "高度相关的文献",
        "confidence": 0.85
    })
    
    mock_client.chat.completions.create.return_value = mock_response
    
    return mock_client

@pytest.fixture
def mock_redis_client():
    """Mock Redis客户端"""
    mock_redis = MagicMock()
    mock_redis.get.return_value = None
    mock_redis.set.return_value = True
    mock_redis.delete.return_value = 1
    mock_redis.keys.return_value = []
    
    return mock_redis

@pytest.fixture
def sample_literature_data():
    """示例文献数据"""
    return {
        "title": "Advanced Machine Learning Techniques for Research",
        "authors": ["Dr. Smith", "Dr. Johnson"],
        "abstract": "This paper presents novel machine learning approaches for scientific research automation.",
        "publication_year": 2023,
        "journal": "Journal of AI Research",
        "doi": "10.1000/example.doi",
        "keywords": ["machine learning", "research automation", "AI"],
        "url": "https://example.com/paper.pdf"
    }

@pytest.fixture
def sample_project_data():
    """示例项目数据"""
    return {
        "name": "AI Research Project",
        "description": "Research project focusing on AI applications",
        "research_field": "Artificial Intelligence",
        "keywords": ["AI", "machine learning", "automation"],
        "objectives": ["Develop new algorithms", "Improve efficiency"]
    }

@pytest.fixture
def mock_file_upload():
    """Mock文件上传"""
    from fastapi import UploadFile
    from io import BytesIO
    
    file_content = b"Mock PDF content for testing"
    file_obj = BytesIO(file_content)
    
    upload_file = UploadFile(
        filename="test.pdf",
        file=file_obj,
        content_type="application/pdf"
    )
    
    return upload_file

# 测试工具函数
class TestDataFactory:
    """测试数据工厂"""
    
    @staticmethod
    def create_user_data(
        email: str = "test@example.com",
        username: str = "testuser",
        membership_type: MembershipType = MembershipType.FREE
    ) -> Dict:
        return {
            "email": email,
            "username": username,
            "password": "testpass123",
            "full_name": "Test User",
            "institution": "Test University",
            "research_field": "Computer Science"
        }
    
    @staticmethod
    def create_literature_data(
        title: str = "Test Literature",
        project_id: int = 1
    ) -> Dict:
        return {
            "title": title,
            "authors": ["Author 1", "Author 2"],
            "abstract": "Test abstract content for literature.",
            "publication_year": 2023,
            "journal": "Test Journal",
            "project_id": project_id,
            "keywords": ["test", "research", "science"]
        }
    
    @staticmethod
    def create_project_data(
        name: str = "Test Project",
        owner_id: int = 1
    ) -> Dict:
        return {
            "name": name,
            "description": "Test project description",
            "research_field": "Computer Science",
            "owner_id": owner_id,
            "keywords": ["test", "project"]
        }

# 性能测试工具
class PerformanceTestHelper:
    """性能测试助手"""
    
    @staticmethod
    async def measure_execution_time(func, *args, **kwargs):
        """测量函数执行时间"""
        import time
        start_time = time.time()
        
        if asyncio.iscoroutinefunction(func):
            result = await func(*args, **kwargs)
        else:
            result = func(*args, **kwargs)
        
        execution_time = time.time() - start_time
        
        return result, execution_time
    
    @staticmethod
    def generate_large_dataset(size: int) -> List[Dict]:
        """生成大量测试数据"""
        return [
            TestDataFactory.create_literature_data(
                title=f"Test Literature {i}",
                project_id=1
            )
            for i in range(size)
        ]

# 集成测试工具
class IntegrationTestHelper:
    """集成测试助手"""
    
    def __init__(self, client: TestClient):
        self.client = client
        self.auth_token = None
    
    async def authenticate_user(self, email: str = "test@example.com", password: str = "testpass123"):
        """认证用户并获取token"""
        response = self.client.post("/api/auth/login", json={
            "email": email,
            "password": password
        })
        
        if response.status_code == 200:
            self.auth_token = response.json()["access_token"]
            return True
        return False
    
    def get_auth_headers(self) -> Dict[str, str]:
        """获取认证头部"""
        if not self.auth_token:
            raise ValueError("用户未认证，请先调用 authenticate_user()")
        
        return {"Authorization": f"Bearer {self.auth_token}"}
    
    async def create_test_project(self, project_data: Optional[Dict] = None) -> Dict:
        """创建测试项目"""
        data = project_data or TestDataFactory.create_project_data()
        
        response = self.client.post(
            "/api/project/create",
            json=data,
            headers=self.get_auth_headers()
        )
        
        return response.json()
    
    async def upload_test_literature(self, project_id: int, literature_data: Optional[Dict] = None) -> Dict:
        """上传测试文献"""
        data = literature_data or TestDataFactory.create_literature_data(project_id=project_id)
        
        response = self.client.post(
            f"/api/literature/upload",
            json=data,
            headers=self.get_auth_headers()
        )
        
        return response.json()

# Pytest插件配置
def pytest_configure(config):
    """Pytest配置"""
    config.addinivalue_line(
        "markers", "unit: 标记单元测试"
    )
    config.addinivalue_line(
        "markers", "integration: 标记集成测试"
    )
    config.addinivalue_line(
        "markers", "e2e: 标记端到端测试"
    )
    config.addinivalue_line(
        "markers", "performance: 标记性能测试"
    )
    config.addinivalue_line(
        "markers", "slow: 标记慢速测试"
    )

# 异步测试支持
pytest_plugins = ('pytest_asyncio',)