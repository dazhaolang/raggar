"""
用户管理API路由
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.core.security import get_current_active_user, get_password_hash
from app.models.user import User, UserMembership, MembershipType

router = APIRouter()

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    institution: Optional[str] = None
    research_field: Optional[str] = None

class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str

class MembershipUpgrade(BaseModel):
    membership_type: str
    payment_info: Optional[dict] = None

@router.get("/profile")
async def get_user_profile(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取用户详细资料"""
    
    membership = db.query(UserMembership).filter(
        UserMembership.user_id == current_user.id
    ).first()
    
    return {
        "id": current_user.id,
        "email": current_user.email,
        "username": current_user.username,
        "full_name": current_user.full_name,
        "institution": current_user.institution,
        "research_field": current_user.research_field,
        "is_active": current_user.is_active,
        "is_verified": current_user.is_verified,
        "created_at": current_user.created_at.isoformat(),
        "last_login": current_user.last_login.isoformat() if current_user.last_login else None,
        "membership": {
            "type": membership.membership_type.value if membership else "free",
            "monthly_literature_used": membership.monthly_literature_used if membership else 0,
            "monthly_queries_used": membership.monthly_queries_used if membership else 0,
            "total_projects": membership.total_projects if membership else 0,
            "subscription_end": membership.subscription_end.isoformat() if membership and membership.subscription_end else None
        }
    }

@router.put("/profile")
async def update_user_profile(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """更新用户资料"""
    
    # 更新用户信息
    if user_update.full_name is not None:
        current_user.full_name = user_update.full_name
    
    if user_update.institution is not None:
        current_user.institution = user_update.institution
    
    if user_update.research_field is not None:
        current_user.research_field = user_update.research_field
    
    db.commit()
    db.refresh(current_user)
    
    return {"message": "用户资料更新成功"}

@router.put("/password")
async def update_password(
    password_update: PasswordUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """更新密码"""
    
    from app.core.security import verify_password
    
    # 验证当前密码
    if not verify_password(password_update.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="当前密码错误")
    
    # 更新密码
    current_user.hashed_password = get_password_hash(password_update.new_password)
    db.commit()
    
    return {"message": "密码更新成功"}

@router.get("/usage-statistics")
async def get_usage_statistics(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """获取用户使用统计"""
    
    membership = db.query(UserMembership).filter(
        UserMembership.user_id == current_user.id
    ).first()
    
    # 计算项目统计
    from app.models.project import Project
    from app.models.literature import Literature
    from app.models.task import Task
    
    total_projects = db.query(Project).filter(Project.owner_id == current_user.id).count()
    
    total_literature = db.query(Literature).join(Project.literature).filter(
        Project.owner_id == current_user.id
    ).count()
    
    total_tasks = db.query(Task).join(Project).filter(
        Project.owner_id == current_user.id
    ).count()
    
    completed_tasks = db.query(Task).join(Project).filter(
        Project.owner_id == current_user.id,
        Task.status == "completed"
    ).count()
    
    # 获取会员限制
    membership_limits = {
        "free": {"literature": 1000, "projects": 5},
        "premium": {"literature": 2000, "projects": 20},
        "enterprise": {"literature": -1, "projects": -1}  # 无限制
    }
    
    current_membership = membership.membership_type.value if membership else "free"
    limits = membership_limits.get(current_membership, membership_limits["free"])
    
    return {
        "membership_type": current_membership,
        "usage": {
            "total_projects": total_projects,
            "total_literature": total_literature,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "monthly_literature_used": membership.monthly_literature_used if membership else 0,
            "monthly_queries_used": membership.monthly_queries_used if membership else 0
        },
        "limits": limits,
        "usage_percentage": {
            "literature": (membership.monthly_literature_used / limits["literature"] * 100) if limits["literature"] > 0 else 0,
            "projects": (total_projects / limits["projects"] * 100) if limits["projects"] > 0 else 0
        }
    }

@router.post("/upgrade-membership")
async def upgrade_membership(
    upgrade_request: MembershipUpgrade,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """升级会员"""
    
    # 验证会员类型
    try:
        new_membership_type = MembershipType(upgrade_request.membership_type)
    except ValueError:
        raise HTTPException(status_code=400, detail="无效的会员类型")
    
    # 获取或创建会员记录
    membership = db.query(UserMembership).filter(
        UserMembership.user_id == current_user.id
    ).first()
    
    if not membership:
        membership = UserMembership(user_id=current_user.id)
        db.add(membership)
    
    # 更新会员类型
    membership.membership_type = new_membership_type
    
    # 这里应该集成支付系统，简化实现
    # 实际项目中需要验证支付信息
    
    from datetime import datetime, timedelta
    if new_membership_type == MembershipType.PREMIUM:
        membership.subscription_start = datetime.utcnow()
        membership.subscription_end = datetime.utcnow() + timedelta(days=30)
    elif new_membership_type == MembershipType.ENTERPRISE:
        membership.subscription_start = datetime.utcnow()
        membership.subscription_end = datetime.utcnow() + timedelta(days=365)
    
    db.commit()
    
    return {
        "message": "会员升级成功",
        "new_membership_type": new_membership_type.value,
        "subscription_end": membership.subscription_end.isoformat() if membership.subscription_end else None
    }