# 科研平台 Claude 集成实施指南

## 项目概述

本项目实现了基于 Anthropic Claude API 的科研平台智能助手，专门为科研工作者提供文献分析、数据处理和研究支持服务。系统采用现代化的架构设计，支持实时交互和状态追踪。

## 核心特性

### 🎯 专业化定位
- **科研专用**：专门为科研场景优化，而非通用AI助手
- **学术严谨**：确保所有输出基于可靠的学术来源
- **可追溯性**：提供完整的信息来源和引用链路

### 🔧 核心功能
- **智能文献搜索**：多维度、语义化的文献检索
- **数据清洁标准化**：自动化的数据质量提升
- **经验增强分析**：基于历史数据的深度洞察
- **实时状态追踪**：透明的任务执行过程

### 🏗️ 技术架构
- **后端**：基于 FastAPI 的 RESTful API 和 WebSocket 服务
- **前端**：Vue.js 响应式界面，支持实时状态展示
- **AI核心**：Claude 3.5 Sonnet 模型，配备专业系统提示词
- **工具集成**：模块化的工具调用架构

## 快速开始

### 1. 环境准备

```bash
# 创建项目目录
mkdir research-platform-claude
cd research-platform-claude

# 创建虚拟环境
python -m venv venv
source venv/bin/activate  # Linux/Mac
# 或 venv\Scripts\activate  # Windows

# 安装依赖
pip install anthropic fastapi uvicorn websockets httpx pydantic python-multipart
```

### 2. 环境变量配置

创建 `.env` 文件：

```bash
# Claude API 配置
CLAUDE_API_KEY=your_claude_api_key_here

# 现有系统API配置（可选，用于实际集成）
LITERATURE_API_BASE=http://localhost:3001
DATA_CLEAN_API_BASE=http://localhost:3002
EXPERIENCE_API_BASE=http://localhost:3003

# 服务器配置
API_HOST=0.0.0.0
API_PORT=8000
```

### 3. 启动服务

```bash
# 直接运行
python claude_research_platform_integration.py

# 或使用 uvicorn
uvicorn claude_research_platform_integration:app --host 0.0.0.0 --port 8000 --reload
```

### 4. 访问界面

1. 打开浏览器访问 `http://localhost:8000`
2. 将 `research_platform_frontend.html` 放在静态文件目录或直接打开
3. 开始与AI助手交互

## 系统架构详解

### 架构图

```
用户界面 (Vue.js)
        ↕ WebSocket/HTTP
API 网关 (FastAPI)
        ↕
Claude API 集成层
        ↕ 工具调用
┌─────────────────┼─────────────────┐
↓                 ↓                 ↓
文献搜索API      数据清洁API      经验增强API
        ↓                 ↓                 ↓
现有系统集成    现有系统集成    现有系统集成
```

### 核心组件

#### 1. 系统提示词 (System Prompt)
- **专业定位**：明确定义为科研助手，非通用AI
- **功能描述**：详细说明平台能力和可用工具
- **工作原则**：规定数据处理、用户交互和质量保证原则
- **响应格式**：标准化的输出格式规范

#### 2. 工具定义 (Tools)
- **literature_search**：文献搜索工具，支持多维度检索
- **data_cleaning**：数据清洁工具，标准化处理流程
- **experience_enhancement**：经验增强工具，深度分析建议

#### 3. API 集成层
- **ClaudeResearchAssistant**：核心AI助手类
- **ResearchPlatformTools**：工具集成管理类
- **流式处理**：支持实时状态推送和结果展示

#### 4. 前端界面
- **实时对话**：WebSocket 支持的实时交互
- **状态追踪**：详细的任务执行过程展示
- **工具可视化**：直观的工具调用和结果展示

## 与现有系统集成

### 1. API 接口适配

修改 `ResearchPlatformTools` 类中的方法，连接到您的实际API：

```python
class ResearchPlatformTools:
    def __init__(self):
        # 配置您的实际API地址
        self.literature_api_base = "https://your-literature-api.com"
        self.data_clean_api_base = "https://your-data-clean-api.com"
        self.experience_api_base = "https://your-experience-api.com"
    
    async def literature_search(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """连接到您的文献搜索API"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.literature_api_base}/api/v1/search",
                json={
                    "query": params["query"],
                    "field": params.get("field"),
                    "time_range": params.get("time_range"),
                    "limit": params.get("limit", 20),
                    "filters": params.get("filters", {})
                },
                headers={"Authorization": f"Bearer {YOUR_API_TOKEN}"}
            )
            return response.json()
```

### 2. 数据格式映射

确保您的API返回格式符合系统期望：

```python
# 期望的文献搜索返回格式
{
    "success": true,
    "total_count": 156,
    "results": [
        {
            "id": "paper_001",
            "title": "论文标题",
            "authors": ["作者1", "作者2"],
            "journal": "期刊名称",
            "year": 2023,
            "abstract": "摘要内容",
            "keywords": ["关键词1", "关键词2"],
            "content_blocks": [
                {
                    "type": "background",
                    "content": "完整的背景部分内容",
                    "embedding": [向量数据]
                }
            ]
        }
    ]
}
```

### 3. Embedding 策略实现

关键技术要求：

```python
# 为每个完整的数据块生成独立的向量
def generate_embeddings(content_blocks):
    """
    为文献的每个完整数据块生成embedding向量
    禁止因长度限制而再次分块
    """
    embeddings = []
    for block in content_blocks:
        # 确保内容块的完整性
        if len(block["content"]) > 0:
            # 使用您选择的embedding模型
            embedding = your_embedding_model.encode(block["content"])
            block["embedding"] = embedding.tolist()
            embeddings.append(block)
    return embeddings
```

## 自定义和扩展

### 1. 添加新工具

在 `RESEARCH_TOOLS` 列表中添加新的工具定义：

```python
{
    "name": "patent_search",
    "description": "搜索专利数据库",
    "input_schema": {
        "type": "object",
        "properties": {
            "query": {"type": "string", "description": "专利搜索关键词"},
            "country": {"type": "string", "enum": ["US", "CN", "EP"], "description": "专利国家"}
        },
        "required": ["query"]
    }
}
```

然后在 `ResearchPlatformTools` 中实现对应方法：

```python
async def patent_search(self, params: Dict[str, Any]) -> Dict[str, Any]:
    """专利搜索实现"""
    # 您的专利搜索逻辑
    pass
```

### 2. 修改系统提示词

根据您的特定需求调整 `RESEARCH_PLATFORM_SYSTEM_PROMPT`：

```python
# 添加特定领域的指导
DOMAIN_SPECIFIC_GUIDANCE = """
### 特定领域支持
- **生物医学**：特别关注临床试验数据和FDA批准状态
- **材料科学**：重点分析材料性能和制备工艺
- **人工智能**：关注算法创新和性能基准测试
"""

# 将其添加到系统提示词中
RESEARCH_PLATFORM_SYSTEM_PROMPT += DOMAIN_SPECIFIC_GUIDANCE
```

### 3. 自定义响应格式

修改响应格式以适应您的前端需求：

```python
def format_literature_results(results):
    """自定义文献结果格式化"""
    formatted = []
    for paper in results:
        formatted.append({
            "id": paper["id"],
            "display_title": f"[{paper['year']}] {paper['title']}",
            "author_string": ", ".join(paper["authors"]),
            "summary": paper["abstract"][:200] + "..." if len(paper["abstract"]) > 200 else paper["abstract"],
            "relevance": paper.get("relevance_score", 0),
            "citation_info": f"引用次数: {paper.get('citation_count', 0)}"
        })
    return formatted
```

## 部署指南

### 1. 开发环境

```bash
# 启动开发服务器
uvicorn claude_research_platform_integration:app --reload --host 0.0.0.0 --port 8000
```

### 2. 生产环境部署

#### Docker 部署

创建 `Dockerfile`：

```dockerfile
FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "claude_research_platform_integration:app", "--host", "0.0.0.0", "--port", "8000"]
```

创建 `docker-compose.yml`：

```yaml
version: '3.8'
services:
  research-platform:
    build: .
    ports:
      - "8000:8000"
    environment:
      - CLAUDE_API_KEY=${CLAUDE_API_KEY}
      - LITERATURE_API_BASE=${LITERATURE_API_BASE}
      - DATA_CLEAN_API_BASE=${DATA_CLEAN_API_BASE}
      - EXPERIENCE_API_BASE=${EXPERIENCE_API_BASE}
    volumes:
      - ./logs:/app/logs
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./research_platform_frontend.html:/usr/share/nginx/html/index.html
    depends_on:
      - research-platform
    restart: unless-stopped
```

#### 使用 Gunicorn

```bash
# 安装 gunicorn
pip install gunicorn

# 启动生产服务器
gunicorn claude_research_platform_integration:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### 3. 反向代理配置

Nginx 配置示例：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://research-platform:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /ws/ {
        proxy_pass http://research-platform:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

## 监控和维护

### 1. 日志配置

```python
import logging
from logging.handlers import RotatingFileHandler

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        RotatingFileHandler('logs/app.log', maxBytes=10*1024*1024, backupCount=5),
        logging.StreamHandler()
    ]
)
```

### 2. 性能监控

```python
import time
from functools import wraps

def monitor_performance(func):
    @wraps(func)
    async def wrapper(*args, **kwargs):
        start_time = time.time()
        result = await func(*args, **kwargs)
        end_time = time.time()
        
        logger.info(f"{func.__name__} 执行时间: {end_time - start_time:.2f}秒")
        return result
    return wrapper

# 在工具方法上使用
@monitor_performance
async def literature_search(self, params):
    # 方法实现
    pass
```

### 3. 错误处理和重试

```python
import asyncio
from tenacity import retry, stop_after_attempt, wait_exponential

@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=4, max=10))
async def robust_api_call(url, data):
    """带重试机制的API调用"""
    async with httpx.AsyncClient() as client:
        response = await client.post(url, json=data, timeout=30.0)
        response.raise_for_status()
        return response.json()
```

## 测试

### 1. 单元测试

```python
import pytest
import asyncio
from claude_research_platform_integration import ClaudeResearchAssistant, UserQuery

@pytest.mark.asyncio
async def test_literature_search():
    assistant = ClaudeResearchAssistant("test_api_key")
    query = UserQuery(message="搜索机器学习相关文献")
    
    # 测试工具调用
    result = await assistant.tools.literature_search({
        "query": "machine learning",
        "limit": 5
    })
    
    assert result["success"] == True
    assert len(result["results"]) > 0

@pytest.mark.asyncio
async def test_query_processing():
    assistant = ClaudeResearchAssistant("test_api_key")
    query = UserQuery(message="分析AI发展趋势")
    
    result = await assistant.process_query_simple(query)
    
    assert result["success"] == True
    assert "content" in result
```

### 2. 集成测试

```python
import httpx
import pytest

@pytest.mark.asyncio
async def test_api_endpoint():
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "http://localhost:8000/api/query",
            json={
                "message": "搜索深度学习相关文献",
                "user_id": "test_user"
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
```

## 最佳实践

### 1. API 使用优化

```python
# 使用连接池优化性能
import httpx

class OptimizedHTTPClient:
    def __init__(self):
        self.client = httpx.AsyncClient(
            limits=httpx.Limits(max_keepalive_connections=20, max_connections=100),
            timeout=httpx.Timeout(30.0)
        )
    
    async def __aenter__(self):
        return self.client
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.client.aclose()
```

### 2. 缓存策略

```python
import redis
import json
import hashlib

class CacheManager:
    def __init__(self):
        self.redis_client = redis.Redis(host='localhost', port=6379, db=0)
    
    def generate_cache_key(self, tool_name: str, params: dict) -> str:
        """生成缓存键"""
        key_data = f"{tool_name}:{json.dumps(params, sort_keys=True)}"
        return hashlib.md5(key_data.encode()).hexdigest()
    
    async def get_cached_result(self, tool_name: str, params: dict):
        """获取缓存结果"""
        cache_key = self.generate_cache_key(tool_name, params)
        cached_data = self.redis_client.get(cache_key)
        
        if cached_data:
            return json.loads(cached_data)
        return None
    
    async def cache_result(self, tool_name: str, params: dict, result: dict, ttl: int = 3600):
        """缓存结果"""
        cache_key = self.generate_cache_key(tool_name, params)
        self.redis_client.setex(cache_key, ttl, json.dumps(result))
```

### 3. 安全配置

```python
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

security = HTTPBearer()

async def verify_api_key(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """API密钥验证"""
    expected_key = os.getenv("API_KEY")
    if not expected_key or credentials.credentials != expected_key:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return credentials.credentials

# 在需要保护的端点使用
@app.post("/api/query", dependencies=[Depends(verify_api_key)])
async def protected_query(query: UserQuery):
    # 处理逻辑
    pass
```

## 故障排除

### 常见问题

1. **Claude API 调用失败**
   - 检查 API 密钥是否正确
   - 确认网络连接正常
   - 查看 API 配额使用情况

2. **WebSocket 连接问题**
   - 检查防火墙设置
   - 确认代理配置正确
   - 查看浏览器控制台错误

3. **工具调用超时**
   - 增加超时时间设置
   - 检查外部API响应速度
   - 实现重试机制

4. **内存使用过高**
   - 优化缓存策略
   - 限制并发请求数量
   - 定期清理无用数据

### 调试技巧

```python
# 启用详细日志
import logging
logging.getLogger("anthropic").setLevel(logging.DEBUG)
logging.getLogger("httpx").setLevel(logging.DEBUG)

# 添加调试中间件
@app.middleware("http")
async def debug_middleware(request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    
    logger.info(f"{request.method} {request.url} - {response.status_code} - {process_time:.2f}s")
    return response
```

## 总结

本实施指南提供了完整的科研平台 Claude 集成方案，包括：

1. **完整的技术实现**：从系统提示词到API集成的全栈解决方案
2. **严格的开发规范**：基于官方文档的标准化实现
3. **灵活的扩展能力**：支持自定义工具和功能扩展
4. **生产级部署**：包含监控、缓存、安全等生产环境考虑
5. **详细的使用指导**：涵盖开发、测试、部署的完整流程

通过本指南，您可以构建一个专业、高效、可扩展的科研平台AI助手系统。