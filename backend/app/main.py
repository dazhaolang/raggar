"""
科研文献智能分析平台 - 主应用入口
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import uvicorn
import os

from app.core.config import settings
from app.core.database import engine, Base
from app.api import (
    auth, 
    literature, 
    analysis, 
    user, 
    project,
    research_direction,
    experiment_design
)

# 创建数据库表
Base.metadata.create_all(bind=engine)

# 创建FastAPI应用
app = FastAPI(
    title="科研文献智能分析平台",
    description="基于AI的科研文献处理和经验增强平台",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# CORS中间件配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 静态文件服务
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# 注册路由
app.include_router(auth.router, prefix="/api/auth", tags=["认证"])
app.include_router(user.router, prefix="/api/user", tags=["用户"])
app.include_router(project.router, prefix="/api/project", tags=["项目"])
app.include_router(literature.router, prefix="/api/literature", tags=["文献"])
app.include_router(analysis.router, prefix="/api/analysis", tags=["分析"])
app.include_router(research_direction.router, prefix="/api", tags=["研究方向"])
app.include_router(experiment_design.router, prefix="/api", tags=["实验设计"])

@app.get("/")
async def root():
    return {"message": "科研文献智能分析平台 API 服务正在运行"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "1.0.0"}

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )