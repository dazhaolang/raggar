# 科研文献智能分析平台 (Research Literature Intelligence Platform)

## 🎯 项目概述

这是一个基于AI的科研文献智能分析平台，旨在帮助科研人员高效处理文献、生成经验知识库，并提供智能化的科研辅助服务。

## ✨ 核心功能

### 🔍 智能文献采集与处理
- 多渠道文献采集（Google Scholar、Semantic Scholar等）
- 基于MinerU的高质量PDF解析
- 智能文献初筛和相关性评估
- 轻结构化数据库构建

### 🧠 经验增强与知识生成
- 迭代式经验书生成
- 动态停止机制优化
- 通用主经验库构建
- RAG增强的智能问答

### 👤 用户体验优化
- 直观的研究方向确定流程
- 实时任务进度可视化
- 可视化轻结构化格式编辑
- 多层次会员服务体系

### 💡 科研全流程支持
- 实验方案设计
- 课题发现与创新点挖掘
- 跨方法研究缺口分析

## 🏗️ 技术架构

```
Frontend (React + TypeScript)
├── 用户界面 (Tailwind CSS + Shadcn/ui)
├── 进度可视化组件
└── 文件上传与管理

Backend (FastAPI + Python)
├── 文献采集服务
├── AI处理引擎
├── 经验增强算法
└── RAG检索系统

Database Layer
├── PostgreSQL (关系数据)
├── pgvector (向量存储)
└── Redis (缓存层)

External Services
├── MinerU (PDF解析)
├── OpenAI API (AI处理)
├── Google Scholar API
└── Semantic Scholar API
```

## 🚀 快速开始

```bash
# 克隆项目
git clone <repository-url>
cd research-literature-platform

# 启动服务
docker-compose up -d

# 访问平台
http://localhost:3000
```

## 📦 主要依赖

- **后端**: FastAPI, SQLAlchemy, pgvector, celery
- **前端**: React, TypeScript, Tailwind CSS, Shadcn/ui
- **AI**: OpenAI, sentence-transformers, langchain
- **文档处理**: MinerU, PyMuPDF
- **数据库**: PostgreSQL, Redis

## 🔧 环境配置

详见 `.env.example` 文件配置说明。

## 📄 许可证

MIT License