# AI Agent 集成系统部署指南

## 概述

本指南将帮助您部署和配置AI Agent集成系统，该系统将Claude Code（或其他AI agent）与您现有的文献搜集、数据清洁和经验增强功能集成。

## 系统架构

```
前端界面 (Vue.js) ←→ API网关 ←→ Claude Code包装器 ←→ 现有系统API
                                    ↓
                              任务分解与并行处理
                                    ↓
                              实时状态推送 (WebSocket)
```

## 环境要求

### 系统要求
- Python 3.8+
- Node.js 16+ (用于前端开发，可选)
- Redis (用于任务队列和缓存)
- PostgreSQL (用于任务状态存储)

### Python依赖
```bash
pip install fastapi uvicorn websockets redis psycopg2-binary httpx pydantic python-multipart
```

## 部署步骤

### 1. 准备环境

```bash
# 创建项目目录
mkdir ai-agent-integration
cd ai-agent-integration

# 创建虚拟环境
python -m venv venv
source venv/bin/activate  # Linux/Mac
# 或 venv\Scripts\activate  # Windows

# 安装依赖
pip install -r requirements.txt
```

### 2. 配置文件

创建 `config.py`:

```python
import os
from typing import Optional

class Settings:
    # API配置
    API_HOST: str = os.getenv("API_HOST", "0.0.0.0")
    API_PORT: int = int(os.getenv("API_PORT", "8000"))
    
    # Claude Code配置
    CLAUDE_API_KEY: Optional[str] = os.getenv("CLAUDE_API_KEY")
    CLAUDE_MODEL: str = os.getenv("CLAUDE_MODEL", "claude-3-sonnet-20240229")
    
    # 数据库配置
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://user:pass@localhost/aiagent")
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379")
    
    # 现有系统API配置
    LITERATURE_API_BASE: str = os.getenv("LITERATURE_API_BASE", "http://localhost:3001")
    DATABASE_CLEAN_API_BASE: str = os.getenv("DATABASE_CLEAN_API_BASE", "http://localhost:3002")
    EXPERIENCE_API_BASE: str = os.getenv("EXPERIENCE_API_BASE", "http://localhost:3003")
    
    # 安全配置
    SECRET_KEY: str = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
    ALLOWED_ORIGINS: list = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8080").split(",")

settings = Settings()
```

### 3. 数据库初始化

创建 `database.py`:

```python
from sqlalchemy import create_engine, Column, String, DateTime, Text, Enum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import enum

from config import settings

engine = create_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class TaskStatusEnum(enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    FAILED = "failed"

class TaskRecord(Base):
    __tablename__ = "tasks"
    
    id = Column(String, primary_key=True)
    session_id = Column(String, nullable=False)
    name = Column(String, nullable=False)
    type = Column(String, nullable=False)
    status = Column(Enum(TaskStatusEnum), default=TaskStatusEnum.PENDING)
    params = Column(Text)  # JSON string
    result = Column(Text)  # JSON string
    error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

# 创建表
Base.metadata.create_all(bind=engine)
```

### 4. 启动服务

#### 开发环境

```bash
# 启动API服务器
python claude_code_wrapper_example.py

# 或使用uvicorn
uvicorn claude_code_wrapper_example:app --host 0.0.0.0 --port 8000 --reload
```

#### 生产环境

使用 `docker-compose.yml`:

```yaml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/aiagent
      - REDIS_URL=redis://redis:6379
      - CLAUDE_API_KEY=${CLAUDE_API_KEY}
    depends_on:
      - db
      - redis
    volumes:
      - ./logs:/app/logs

  db:
    image: postgres:13
    environment:
      - POSTGRES_DB=aiagent
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:6-alpine
    ports:
      - "6379:6379"

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./frontend_example.html:/usr/share/nginx/html/index.html
    depends_on:
      - api

volumes:
  postgres_data:
```

对应的 `Dockerfile`:

```dockerfile
FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "claude_code_wrapper_example:app", "--host", "0.0.0.0", "--port", "8000"]
```

### 5. Nginx配置

创建 `nginx.conf`:

```nginx
events {
    worker_connections 1024;
}

http {
    upstream api_backend {
        server api:8000;
    }

    server {
        listen 80;
        server_name localhost;

        # 静态文件
        location / {
            root /usr/share/nginx/html;
            index index.html;
            try_files $uri $uri/ /index.html;
        }

        # API代理
        location /api/ {
            proxy_pass http://api_backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # WebSocket代理
        location /ws/ {
            proxy_pass http://api_backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

## 与现有系统集成

### 1. 文献搜集API集成

修改 `claude_code_wrapper_example.py` 中的 `LiteratureSearchTool`:

```python
class LiteratureSearchTool(SystemTool):
    def __init__(self, api_base_url: str):
        super().__init__(
            name="literature_search",
            description="搜索相关文献并返回结构化结果"
        )
        self.api_base_url = api_base_url
    
    async def execute(self, params: Dict[str, Any]) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.api_base_url}/search",
                json=params,
                timeout=30.0
            )
            response.raise_for_status()
            return response.json()
```

### 2. 数据清洁API集成

```python
class DatabaseCleanTool(SystemTool):
    def __init__(self, api_base_url: str):
        super().__init__(
            name="database_clean",
            description="对数据进行清洁化处理"
        )
        self.api_base_url = api_base_url
    
    async def execute(self, params: Dict[str, Any]) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.api_base_url}/clean",
                json=params,
                timeout=60.0
            )
            response.raise_for_status()
            return response.json()
```

### 3. 经验增强API集成

```python
class ExperienceEnhanceTool(SystemTool):
    def __init__(self, api_base_url: str):
        super().__init__(
            name="experience_enhance",
            description="基于历史经验增强当前分析"
        )
        self.api_base_url = api_base_url
    
    async def execute(self, params: Dict[str, Any]) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.api_base_url}/enhance",
                json=params,
                timeout=45.0
            )
            response.raise_for_status()
            return response.json()
```

## 监控和日志

### 1. 日志配置

创建 `logging_config.py`:

```python
import logging
import sys
from logging.handlers import RotatingFileHandler
import os

def setup_logging():
    # 创建日志目录
    os.makedirs("logs", exist_ok=True)
    
    # 配置根日志器
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
        handlers=[
            # 控制台输出
            logging.StreamHandler(sys.stdout),
            # 文件输出（自动轮转）
            RotatingFileHandler(
                "logs/app.log",
                maxBytes=10*1024*1024,  # 10MB
                backupCount=5
            )
        ]
    )
    
    # 设置特定模块的日志级别
    logging.getLogger("uvicorn").setLevel(logging.WARNING)
    logging.getLogger("httpx").setLevel(logging.WARNING)

# 在应用启动时调用
setup_logging()
```

### 2. 健康检查和监控

添加监控端点：

```python
@app.get("/api/metrics")
async def get_metrics():
    """获取系统指标"""
    return {
        "active_sessions": len(wrapper.active_sessions),
        "total_tasks_completed": get_total_completed_tasks(),
        "system_status": "healthy",
        "uptime": get_uptime(),
        "memory_usage": get_memory_usage()
    }

@app.get("/api/sessions/{session_id}")
async def get_session_status(session_id: str):
    """获取特定会话状态"""
    session = wrapper.active_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    return {
        "session_id": session_id,
        "status": session.get("status"),
        "tasks": session.get("tasks", []),
        "created_at": session.get("created_at")
    }
```

## 性能优化

### 1. 缓存策略

使用Redis缓存常用结果：

```python
import redis
import json
import hashlib

redis_client = redis.from_url(settings.REDIS_URL)

async def cached_execute(tool_name: str, params: Dict[str, Any], execute_func):
    # 生成缓存键
    cache_key = f"{tool_name}:{hashlib.md5(json.dumps(params, sort_keys=True).encode()).hexdigest()}"
    
    # 尝试从缓存获取
    cached_result = redis_client.get(cache_key)
    if cached_result:
        return json.loads(cached_result)
    
    # 执行实际操作
    result = await execute_func(params)
    
    # 缓存结果（1小时过期）
    redis_client.setex(cache_key, 3600, json.dumps(result))
    
    return result
```

### 2. 连接池配置

```python
# 配置HTTP客户端连接池
http_client = httpx.AsyncClient(
    limits=httpx.Limits(
        max_keepalive_connections=20,
        max_connections=100
    ),
    timeout=httpx.Timeout(30.0)
)
```

### 3. 并发控制

```python
import asyncio

# 限制并发任务数量
semaphore = asyncio.Semaphore(5)

async def execute_with_limit(task_func):
    async with semaphore:
        return await task_func()
```

## 安全配置

### 1. API密钥管理

```python
from functools import wraps
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

security = HTTPBearer()

def verify_api_key(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if credentials.credentials != settings.API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return credentials.credentials

# 在需要认证的端点使用
@app.post("/api/chat", dependencies=[Depends(verify_api_key)])
async def protected_chat_api(request: UserRequest):
    # ...
```

### 2. 请求限制

```python
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

@app.post("/api/chat")
@limiter.limit("10/minute")
async def rate_limited_chat(request: Request, user_request: UserRequest):
    # ...
```

## 测试

### 1. 单元测试

创建 `test_wrapper.py`:

```python
import pytest
import asyncio
from claude_code_wrapper_example import ClaudeCodeWrapper, UserRequest

@pytest.mark.asyncio
async def test_task_decomposition():
    wrapper = ClaudeCodeWrapper()
    request = "分析机器学习在医疗领域的应用"
    
    tasks = await wrapper.decompose_task(request)
    
    assert len(tasks) > 0
    assert any("literature_search" in task.type.value for task in tasks)

@pytest.mark.asyncio
async def test_literature_search():
    wrapper = ClaudeCodeWrapper()
    tool = wrapper.tools["literature_search"]
    
    result = await tool.execute({
        "query": "machine learning healthcare",
        "limit": 5
    })
    
    assert result["success"] == True
    assert "results" in result
```

### 2. 集成测试

```python
import httpx
import pytest

@pytest.mark.asyncio
async def test_api_endpoint():
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "http://localhost:8000/api/chat",
            json={
                "message": "搜索机器学习相关文献",
                "user_id": "test_user"
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
```

### 3. 负载测试

使用 `locust` 进行负载测试：

```python
from locust import HttpUser, task, between

class AIAgentUser(HttpUser):
    wait_time = between(1, 3)
    
    @task
    def chat_request(self):
        self.client.post("/api/chat", json={
            "message": "分析人工智能发展趋势",
            "user_id": f"user_{self.user_id}"
        })
    
    @task(2)
    def health_check(self):
        self.client.get("/api/health")
```

## 故障排除

### 常见问题

1. **WebSocket连接失败**
   - 检查防火墙设置
   - 确认Nginx配置正确
   - 查看浏览器控制台错误

2. **任务执行超时**
   - 增加HTTP客户端超时设置
   - 检查外部API响应时间
   - 考虑增加任务重试机制

3. **内存使用过高**
   - 检查是否有内存泄漏
   - 优化缓存策略
   - 限制并发任务数量

### 日志分析

```bash
# 查看实时日志
tail -f logs/app.log

# 搜索错误日志
grep "ERROR" logs/app.log

# 分析访问模式
grep "POST /api/chat" logs/app.log | wc -l
```

## 维护和更新

### 1. 数据库迁移

```python
# migrations/001_add_session_table.py
from sqlalchemy import Column, String, DateTime, create_engine
from database import Base, engine

def upgrade():
    # 添加新表或字段
    pass

def downgrade():
    # 回滚操作
    pass
```

### 2. 配置更新

```bash
# 更新配置而不重启
kill -HUP $(pgrep -f "uvicorn.*claude_code_wrapper")
```

### 3. 备份策略

```bash
# 数据库备份
pg_dump -h localhost -U postgres aiagent > backup_$(date +%Y%m%d).sql

# Redis备份
redis-cli BGSAVE
```

## 总结

通过本部署指南，您可以：

1. 成功部署AI Agent集成系统
2. 将现有功能集成为AI工具
3. 实现实时任务状态监控
4. 配置生产环境的安全和性能优化
5. 建立完整的监控和维护流程

系统部署完成后，用户可以通过Web界面与AI助手交互，AI助手会智能分解任务并调用您的现有系统功能，为用户提供综合性的分析结果。