"""
统一异常处理系统
提供标准化的错误定义和处理机制
"""

from fastapi import HTTPException, status
from typing import Dict, Any, Optional
from enum import Enum
import traceback
from loguru import logger

class ErrorCode(Enum):
    """标准错误码定义"""
    
    # 认证相关 (1000-1099)
    INVALID_CREDENTIALS = "AUTH_1001"
    TOKEN_EXPIRED = "AUTH_1002"
    INSUFFICIENT_PERMISSIONS = "AUTH_1003"
    ACCOUNT_DISABLED = "AUTH_1004"
    EMAIL_ALREADY_EXISTS = "AUTH_1005"
    USERNAME_ALREADY_EXISTS = "AUTH_1006"
    
    # 用户相关 (1100-1199)
    USER_NOT_FOUND = "USER_1101"
    INVALID_USER_DATA = "USER_1102"
    MEMBERSHIP_LIMIT_EXCEEDED = "USER_1103"
    UPGRADE_REQUIRED = "USER_1104"
    
    # 项目相关 (1200-1299)
    PROJECT_NOT_FOUND = "PROJECT_1201"
    PROJECT_ACCESS_DENIED = "PROJECT_1202"
    PROJECT_NAME_EXISTS = "PROJECT_1203"
    INVALID_PROJECT_STATUS = "PROJECT_1204"
    PROJECT_LIMIT_EXCEEDED = "PROJECT_1205"
    
    # 文献相关 (1300-1399)
    LITERATURE_NOT_FOUND = "LITERATURE_1301"
    INVALID_LITERATURE_DATA = "LITERATURE_1302"
    LITERATURE_LIMIT_EXCEEDED = "LITERATURE_1303"
    PARSING_FAILED = "LITERATURE_1304"
    DUPLICATE_LITERATURE = "LITERATURE_1305"
    
    # 任务相关 (1400-1499)
    TASK_NOT_FOUND = "TASK_1401"
    TASK_ALREADY_RUNNING = "TASK_1402"
    TASK_FAILED = "TASK_1403"
    INVALID_TASK_STATUS = "TASK_1404"
    
    # AI服务相关 (1500-1599)
    AI_SERVICE_UNAVAILABLE = "AI_1501"
    AI_QUOTA_EXCEEDED = "AI_1502"
    AI_RESPONSE_INVALID = "AI_1503"
    AI_PROCESSING_FAILED = "AI_1504"
    
    # 文件相关 (1600-1699)
    FILE_NOT_FOUND = "FILE_1601"
    FILE_TOO_LARGE = "FILE_1602"
    INVALID_FILE_TYPE = "FILE_1603"
    FILE_UPLOAD_FAILED = "FILE_1604"
    FILE_PROCESSING_FAILED = "FILE_1605"
    
    # 系统相关 (1700-1799)
    DATABASE_ERROR = "SYSTEM_1701"
    REDIS_ERROR = "SYSTEM_1702"
    EXTERNAL_API_ERROR = "SYSTEM_1703"
    RATE_LIMIT_EXCEEDED = "SYSTEM_1704"
    MAINTENANCE_MODE = "SYSTEM_1705"
    
    # 业务逻辑相关 (1800-1899)
    INVALID_OPERATION = "BUSINESS_1801"
    WORKFLOW_ERROR = "BUSINESS_1802"
    DATA_INCONSISTENCY = "BUSINESS_1803"
    VALIDATION_FAILED = "BUSINESS_1804"

class ApplicationError(Exception):
    """应用程序基础异常类"""
    
    def __init__(
        self, 
        error_code: ErrorCode,
        message: str,
        details: Optional[Dict[str, Any]] = None,
        http_status: int = 500
    ):
        self.error_code = error_code
        self.message = message
        self.details = details or {}
        self.http_status = http_status
        super().__init__(message)
    
    def to_dict(self) -> Dict[str, Any]:
        """转换为字典格式"""
        return {
            "error_code": self.error_code.value,
            "message": self.message,
            "details": self.details,
            "timestamp": datetime.utcnow().isoformat()
        }

class ValidationError(ApplicationError):
    """验证错误"""
    
    def __init__(self, message: str, field_errors: Optional[Dict[str, str]] = None):
        super().__init__(
            ErrorCode.VALIDATION_FAILED,
            message,
            {"field_errors": field_errors or {}},
            400
        )

class AuthenticationError(ApplicationError):
    """认证错误"""
    
    def __init__(self, error_code: ErrorCode, message: str):
        super().__init__(error_code, message, {}, 401)

class AuthorizationError(ApplicationError):
    """授权错误"""
    
    def __init__(self, message: str = "权限不足"):
        super().__init__(
            ErrorCode.INSUFFICIENT_PERMISSIONS,
            message,
            {},
            403
        )

class NotFoundError(ApplicationError):
    """资源不存在错误"""
    
    def __init__(self, resource_type: str, resource_id: Any):
        super().__init__(
            ErrorCode.PROJECT_NOT_FOUND,  # 根据资源类型选择合适的错误码
            f"{resource_type}不存在: {resource_id}",
            {"resource_type": resource_type, "resource_id": str(resource_id)},
            404
        )

class BusinessLogicError(ApplicationError):
    """业务逻辑错误"""
    
    def __init__(self, error_code: ErrorCode, message: str, details: Optional[Dict] = None):
        super().__init__(error_code, message, details, 400)

class ExternalServiceError(ApplicationError):
    """外部服务错误"""
    
    def __init__(self, service_name: str, message: str, status_code: Optional[int] = None):
        super().__init__(
            ErrorCode.EXTERNAL_API_ERROR,
            f"{service_name}服务错误: {message}",
            {"service_name": service_name, "external_status_code": status_code},
            502
        )

# ============================================
# 错误处理装饰器
# ============================================

def handle_exceptions(
    default_error_code: ErrorCode = ErrorCode.INVALID_OPERATION,
    log_errors: bool = True
):
    """统一异常处理装饰器"""
    
    def decorator(func):
        async def wrapper(*args, **kwargs):
            try:
                return await func(*args, **kwargs)
            except ApplicationError:
                # 重新抛出应用程序异常
                raise
            except HTTPException:
                # 重新抛出HTTP异常
                raise
            except Exception as e:
                # 处理未预期的异常
                if log_errors:
                    logger.error(f"未处理的异常 in {func.__name__}: {str(e)}")
                    logger.error(traceback.format_exc())
                
                # 转换为应用程序异常
                raise ApplicationError(
                    default_error_code,
                    f"操作失败: {str(e)}",
                    {"function": func.__name__, "args": str(args)[:200]},
                    500
                )
        
        return wrapper
    return decorator

# ============================================
# 异常转换器
# ============================================

def convert_to_http_exception(app_error: ApplicationError) -> HTTPException:
    """将应用程序异常转换为HTTP异常"""
    
    return HTTPException(
        status_code=app_error.http_status,
        detail={
            "error_code": app_error.error_code.value,
            "message": app_error.message,
            "details": app_error.details,
            "timestamp": datetime.utcnow().isoformat()
        }
    )

# ============================================
# 全局异常处理器
# ============================================

from fastapi import Request, FastAPI
from fastapi.responses import JSONResponse

async def application_error_handler(request: Request, exc: ApplicationError) -> JSONResponse:
    """应用程序异常处理器"""
    
    # 记录错误
    logger.error(f"应用程序错误: {exc.error_code.value} - {exc.message}")
    if exc.details:
        logger.error(f"错误详情: {exc.details}")
    
    return JSONResponse(
        status_code=exc.http_status,
        content=exc.to_dict()
    )

async def validation_error_handler(request: Request, exc: ValidationError) -> JSONResponse:
    """验证错误处理器"""
    
    logger.warning(f"验证错误: {exc.message}")
    
    return JSONResponse(
        status_code=400,
        content={
            "error_code": exc.error_code.value,
            "message": exc.message,
            "field_errors": exc.details.get("field_errors", {}),
            "timestamp": datetime.utcnow().isoformat()
        }
    )

async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """HTTP异常处理器"""
    
    # 如果detail是字典（我们的标准格式），直接返回
    if isinstance(exc.detail, dict):
        return JSONResponse(
            status_code=exc.status_code,
            content=exc.detail
        )
    
    # 如果是字符串，包装为标准格式
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error_code": f"HTTP_{exc.status_code}",
            "message": str(exc.detail),
            "details": {},
            "timestamp": datetime.utcnow().isoformat()
        }
    )

def setup_exception_handlers(app: FastAPI):
    """设置全局异常处理器"""
    
    app.add_exception_handler(ApplicationError, application_error_handler)
    app.add_exception_handler(ValidationError, validation_error_handler)
    app.add_exception_handler(HTTPException, http_exception_handler)

# ============================================
# 错误工厂方法
# ============================================

class ErrorFactory:
    """错误工厂"""
    
    @staticmethod
    def user_not_found(user_id: int) -> ApplicationError:
        return ApplicationError(
            ErrorCode.USER_NOT_FOUND,
            f"用户不存在: {user_id}",
            {"user_id": user_id},
            404
        )
    
    @staticmethod
    def project_not_found(project_id: int) -> ApplicationError:
        return ApplicationError(
            ErrorCode.PROJECT_NOT_FOUND,
            f"项目不存在: {project_id}",
            {"project_id": project_id},
            404
        )
    
    @staticmethod
    def literature_not_found(literature_id: int) -> ApplicationError:
        return ApplicationError(
            ErrorCode.LITERATURE_NOT_FOUND,
            f"文献不存在: {literature_id}",
            {"literature_id": literature_id},
            404
        )
    
    @staticmethod
    def insufficient_permissions(resource_type: str, action: str) -> ApplicationError:
        return ApplicationError(
            ErrorCode.INSUFFICIENT_PERMISSIONS,
            f"无权限执行操作: {action} on {resource_type}",
            {"resource_type": resource_type, "action": action},
            403
        )
    
    @staticmethod
    def membership_limit_exceeded(limit_type: str, current: int, maximum: int) -> ApplicationError:
        return ApplicationError(
            ErrorCode.MEMBERSHIP_LIMIT_EXCEEDED,
            f"{limit_type}超出限制: {current}/{maximum}",
            {"limit_type": limit_type, "current": current, "maximum": maximum},
            403
        )
    
    @staticmethod
    def ai_service_error(service_name: str, error_message: str) -> ApplicationError:
        return ApplicationError(
            ErrorCode.AI_PROCESSING_FAILED,
            f"AI服务处理失败: {error_message}",
            {"service_name": service_name, "original_error": error_message},
            502
        )
    
    @staticmethod
    def external_api_error(api_name: str, status_code: int, message: str) -> ApplicationError:
        return ApplicationError(
            ErrorCode.EXTERNAL_API_ERROR,
            f"外部API调用失败: {api_name}",
            {"api_name": api_name, "status_code": status_code, "message": message},
            502
        )
    
    @staticmethod
    def validation_error(field_name: str, value: Any, constraint: str) -> ValidationError:
        return ValidationError(
            f"字段验证失败: {field_name}",
            {field_name: f"值 '{value}' 不满足约束: {constraint}"}
        )

# 全局错误工厂实例
error_factory = ErrorFactory()