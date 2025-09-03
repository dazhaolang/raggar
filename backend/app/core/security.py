"""
安全认证相关功能
"""

from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models.user import User
from app.core.exceptions import ErrorFactory, AuthenticationError, ErrorCode

# 密码加密上下文
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT认证
security = HTTPBearer()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """验证密码"""
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    """生成密码哈希"""
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """创建访问令牌"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
    return encoded_jwt

def verify_token(token: str) -> Optional[dict]:
    """验证令牌"""
    try:
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        return payload
    except JWTError:
        return None

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """获取当前用户"""
    
    try:
        token = credentials.credentials
        payload = verify_token(token)
        
        if payload is None:
            raise AuthenticationError(ErrorCode.TOKEN_EXPIRED, "令牌无效或已过期")
        
        user_id: int = payload.get("sub")
        if user_id is None:
            raise AuthenticationError(ErrorCode.INVALID_CREDENTIALS, "令牌中缺少用户信息")
        
        user = db.query(User).filter(User.id == user_id).first()
        if user is None:
            raise AuthenticationError(ErrorCode.USER_NOT_FOUND, f"用户不存在: {user_id}")
        
        # 更新最后登录时间
        user.last_login = datetime.utcnow()
        db.commit()
        
        return user
        
    except AuthenticationError:
        raise
    except Exception as e:
        logger.error(f"获取当前用户失败: {e}")
        raise AuthenticationError(ErrorCode.INVALID_CREDENTIALS, "身份验证失败")

async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    """获取当前活跃用户"""
    if not current_user.is_active:
        raise AuthenticationError(ErrorCode.ACCOUNT_DISABLED, "账户已被禁用")
    return current_user