# 科研文献智能分析平台 - 快速设置指南

## 🚀 一键启动

```bash
# 1. 克隆项目（如果需要）
git clone <repository-url>
cd research-literature-platform

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，配置必要的API密钥

# 3. 一键启动
./start.sh
```

## 📋 环境要求

- Docker 20.0+
- Docker Compose 2.0+
- 至少 4GB 可用内存
- 至少 10GB 可用磁盘空间

## 🔑 必要配置

### 1. OpenAI API密钥（必需）

编辑 `.env` 文件，配置您的OpenAI API密钥：

```bash
OPENAI_API_KEY=sk-your-actual-openai-api-key-here
```

### 2. Semantic Scholar API密钥（可选）

```bash
SEMANTIC_SCHOLAR_API_KEY=your-semantic-scholar-api-key
```

如果没有Semantic Scholar API密钥，系统将仅使用Google Scholar进行文献采集。

## 🌐 访问地址

启动成功后，您可以通过以下地址访问：

- **前端界面**: http://localhost:3000
- **后端API**: http://localhost:8000  
- **API文档**: http://localhost:8000/api/docs
- **数据库**: localhost:5432 (用户名: postgres, 密码: postgres123)

## 👤 演示账户

系统已预置演示账户，您可以直接登录体验：

- **邮箱**: demo@research-platform.com
- **密码**: demo123456
- **会员类型**: 专业版

## 📁 项目结构

```
research-literature-platform/
├── backend/                 # 后端服务
│   ├── app/                # 应用代码
│   │   ├── api/           # API路由
│   │   ├── core/          # 核心配置
│   │   ├── models/        # 数据模型
│   │   ├── services/      # 业务服务
│   │   ├── tasks/         # 后台任务
│   │   └── utils/         # 工具函数
│   ├── alembic/           # 数据库迁移
│   └── sql/               # SQL脚本
├── frontend/               # 前端应用
│   ├── src/               # 源代码
│   │   ├── components/    # React组件
│   │   ├── pages/         # 页面组件
│   │   ├── services/      # API服务
│   │   ├── stores/        # 状态管理
│   │   └── types/         # 类型定义
│   └── public/            # 静态资源
├── docker-compose.yml     # Docker编排
├── .env                   # 环境配置
└── start.sh              # 启动脚本
```

## 🔧 核心功能

### 1. 智能文献采集
- 多渠道文献采集（Google Scholar、Semantic Scholar）
- AI智能初筛和相关性评估
- 自动去重和质量评分

### 2. PDF智能解析
- 集成MinerU高质量PDF解析
- 提取文本、表格、图像、公式
- 转换为结构化Markdown格式

### 3. 经验增强算法
- 迭代式经验书生成
- 动态停止机制
- 通用主经验库构建

### 4. 智能问答系统
- 基于RAG的向量检索
- 多模态搜索（向量+关键词）
- 置信度评估和建议生成

### 5. 创新发现引擎
- 研究空白识别
- 跨方法创新机会发现
- 可行性和影响力评估

## 🛠️ 开发调试

### 查看日志
```bash
# 查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 重启服务
```bash
# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart backend
```

### 进入容器调试
```bash
# 进入后端容器
docker-compose exec backend bash

# 进入数据库容器
docker-compose exec postgres psql -U postgres -d research_platform
```

## 📊 性能优化

### 数据库优化
- 已配置向量索引（pgvector）
- 全文搜索索引（pg_trgm）
- 查询性能优化

### 缓存策略
- Redis缓存热点数据
- API响应缓存
- 向量嵌入缓存

### 并发处理
- Celery异步任务队列
- 批量文献处理
- 限流和熔断机制

## 🔒 安全特性

- JWT令牌认证
- 密码加密存储
- API访问限制
- 文件上传安全检查
- SQL注入防护

## 📈 监控和维护

### 健康检查
- 后端健康检查: http://localhost:8000/health
- 数据库连接监控
- Redis连接状态

### 备份策略
```bash
# 数据库备份
docker-compose exec postgres pg_dump -U postgres research_platform > backup.sql

# 恢复数据库
docker-compose exec -T postgres psql -U postgres research_platform < backup.sql
```

## 🆘 故障排除

### 常见问题

1. **服务启动失败**
   - 检查端口是否被占用
   - 确认Docker服务正常运行
   - 查看错误日志

2. **API调用失败**
   - 验证OpenAI API密钥是否正确
   - 检查网络连接
   - 确认API额度是否充足

3. **文献采集失败**
   - 检查外部API服务状态
   - 验证API密钥配置
   - 查看限流和错误日志

4. **PDF解析失败**
   - 确认MinerU依赖安装正确
   - 检查PDF文件格式和大小
   - 查看解析错误日志

### 获取帮助

- 查看API文档: http://localhost:8000/api/docs
- 检查日志文件
- 联系技术支持

## 🔄 更新和升级

```bash
# 拉取最新代码
git pull

# 重新构建镜像
docker-compose build

# 重启服务
docker-compose up -d
```

---

**注意**: 首次启动可能需要较长时间来下载Docker镜像和安装依赖。请耐心等待。