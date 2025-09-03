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
    experiment_design,
    literature_workflow,
    batch_operations,
    monitoring
)
from app.services.multi_model_coordinator import multi_model_coordinator, DEFAULT_MODEL_CONFIGS
from app.middleware.performance_monitor import PerformanceMonitorMiddleware
from app.core.exceptions import setup_exception_handlers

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

# 性能监控中间件
app.add_middleware(PerformanceMonitorMiddleware)

# 设置统一异常处理
setup_exception_handlers(app)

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
app.include_router(literature_workflow.router, tags=["文献工作流"])
app.include_router(batch_operations.router, prefix="/api", tags=["批量操作"])
app.include_router(monitoring.router, prefix="/api", tags=["监控"])

@app.get("/")
async def root():
    return {"message": "科研文献智能分析平台 API 服务正在运行"}

@app.get("/health")
async def health_check():
    try:
        # Get system health status
        system_status = multi_model_coordinator.get_system_status()
        health_status = await multi_model_coordinator.health_check()
        
        return {
            "status": "healthy" if health_status["overall_health"] == "healthy" else "degraded",
            "version": "1.0.0",
            "system_status": system_status,
            "health_details": health_status
        }
    except Exception as e:
        return {
            "status": "error",
            "version": "1.0.0",
            "error": str(e)
        }

@app.get("/api/system/status")
async def get_system_status():
    """获取系统状态详情"""
    return multi_model_coordinator.get_system_status()

@app.on_event("startup")
async def startup_event():
    """应用启动时初始化多模型协调器"""
    try:
        multi_model_coordinator.initialize_models(DEFAULT_MODEL_CONFIGS)
        await multi_model_coordinator.start_workers(num_workers=3)
        print("多模型协调器初始化完成")
    except Exception as e:
        print(f"多模型协调器初始化失败: {e}")

@app.on_event("shutdown")
async def shutdown_event():
    """应用关闭时清理资源"""
    try:
        await multi_model_coordinator.stop_workers()
        print("多模型协调器已关闭")
    except Exception as e:
        print(f"关闭多模型协调器时出错: {e}")

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )