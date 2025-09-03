/**
 * 错误处理工具类
 * 提供用户友好的错误消息和统一的错误处理机制
 */

export enum ErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',
  API_LIMIT_EXCEEDED = 'API_LIMIT_EXCEEDED',
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE = 'INVALID_FILE_TYPE',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  SERVER_ERROR = 'SERVER_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

export interface ErrorInfo {
  type: ErrorType
  title: string
  message: string
  suggestion?: string
  actionable?: boolean
  retryable?: boolean
}

const errorMessages: Record<ErrorType, ErrorInfo> = {
  [ErrorType.NETWORK_ERROR]: {
    type: ErrorType.NETWORK_ERROR,
    title: '网络连接异常',
    message: '无法连接到服务器，请检查您的网络连接',
    suggestion: '请检查网络设置后重试，或联系系统管理员',
    actionable: true,
    retryable: true
  },
  [ErrorType.API_LIMIT_EXCEEDED]: {
    type: ErrorType.API_LIMIT_EXCEEDED,
    title: 'API调用次数超限',
    message: '今日API调用次数已达上限',
    suggestion: '请明日再试，或升级到高级会员获得更多调用次数',
    actionable: true,
    retryable: false
  },
  [ErrorType.FILE_TOO_LARGE]: {
    type: ErrorType.FILE_TOO_LARGE,
    title: '文件过大',
    message: '文件大小超过100MB限制',
    suggestion: '请选择小于100MB的文件，或将文件分割后上传',
    actionable: true,
    retryable: false
  },
  [ErrorType.INVALID_FILE_TYPE]: {
    type: ErrorType.INVALID_FILE_TYPE,
    title: '文件格式不支持',
    message: '当前文件格式不受支持',
    suggestion: '请选择PDF、DOC、DOCX、TXT或MD格式的文件',
    actionable: true,
    retryable: false
  },
  [ErrorType.AUTHENTICATION_ERROR]: {
    type: ErrorType.AUTHENTICATION_ERROR,
    title: '身份验证失败',
    message: '登录状态已过期，请重新登录',
    suggestion: '请重新登录后继续操作',
    actionable: true,
    retryable: false
  },
  [ErrorType.PERMISSION_DENIED]: {
    type: ErrorType.PERMISSION_DENIED,
    title: '权限不足',
    message: '您没有执行此操作的权限',
    suggestion: '请联系项目管理员获取相应权限',
    actionable: false,
    retryable: false
  },
  [ErrorType.SERVER_ERROR]: {
    type: ErrorType.SERVER_ERROR,
    title: '服务器错误',
    message: '服务器处理请求时发生错误',
    suggestion: '请稍后重试，如问题持续请联系技术支持',
    actionable: true,
    retryable: true
  },
  [ErrorType.VALIDATION_ERROR]: {
    type: ErrorType.VALIDATION_ERROR,
    title: '输入验证失败',
    message: '请检查输入的信息是否正确',
    suggestion: '请按照提示修正输入内容后重试',
    actionable: true,
    retryable: false
  },
  [ErrorType.TIMEOUT_ERROR]: {
    type: ErrorType.TIMEOUT_ERROR,
    title: '请求超时',
    message: '服务器响应时间过长',
    suggestion: '请检查网络连接或稍后重试',
    actionable: true,
    retryable: true
  },
  [ErrorType.UNKNOWN_ERROR]: {
    type: ErrorType.UNKNOWN_ERROR,
    title: '未知错误',
    message: '发生了未预期的错误',
    suggestion: '请重试操作，如问题持续请联系技术支持',
    actionable: true,
    retryable: true
  }
}

export class ErrorHandler {
  /**
   * 根据错误响应解析错误类型
   */
  static parseError(error: any): ErrorInfo {
    // 网络错误
    if (!error.response) {
      return errorMessages[ErrorType.NETWORK_ERROR]
    }

    const status = error.response?.status
    const data = error.response?.data

    // 检查是否是标准化的错误格式
    if (data && typeof data === 'object' && data.error_code) {
      return this.parseStandardError(data)
    }

    // 兼容旧格式的错误处理
    return this.parseLegacyError(status, data)
  }

  /**
   * 解析标准化错误格式
   */
  private static parseStandardError(errorData: any): ErrorInfo {
    const errorCode = errorData.error_code
    
    // 根据错误码映射到前端错误类型
    const codeToTypeMap: Record<string, ErrorType> = {
      'AUTH_1001': ErrorType.AUTHENTICATION_ERROR,
      'AUTH_1002': ErrorType.AUTHENTICATION_ERROR,
      'AUTH_1003': ErrorType.PERMISSION_DENIED,
      'AUTH_1004': ErrorType.AUTHENTICATION_ERROR,
      'AUTH_1005': ErrorType.VALIDATION_ERROR,
      'AUTH_1006': ErrorType.VALIDATION_ERROR,
      'USER_1103': ErrorType.API_LIMIT_EXCEEDED,
      'USER_1104': ErrorType.API_LIMIT_EXCEEDED,
      'FILE_1602': ErrorType.FILE_TOO_LARGE,
      'FILE_1603': ErrorType.INVALID_FILE_TYPE,
      'SYSTEM_1704': ErrorType.API_LIMIT_EXCEEDED,
    }
    
    const errorType = codeToTypeMap[errorCode] || ErrorType.UNKNOWN_ERROR
    const baseInfo = errorMessages[errorType]
    
    return {
      ...baseInfo,
      message: errorData.message || baseInfo.message,
      suggestion: errorData.details?.suggestion || baseInfo.suggestion
    }
  }

  /**
   * 解析旧格式错误（向后兼容）
   */
  private static parseLegacyError(status: number, data: any): ErrorInfo {
    // 根据HTTP状态码判断错误类型
    switch (status) {
      case 400:
        if (data?.detail?.includes('文件')) {
          return errorMessages[ErrorType.INVALID_FILE_TYPE]
        }
        return errorMessages[ErrorType.VALIDATION_ERROR]
      
      case 401:
        return errorMessages[ErrorType.AUTHENTICATION_ERROR]
      
      case 403:
        return errorMessages[ErrorType.PERMISSION_DENIED]
      
      case 413:
        return errorMessages[ErrorType.FILE_TOO_LARGE]
      
      case 429:
        return errorMessages[ErrorType.API_LIMIT_EXCEEDED]
      
      case 408:
        return errorMessages[ErrorType.TIMEOUT_ERROR]
      
      case 500:
      case 502:
      case 503:
      case 504:
        return errorMessages[ErrorType.SERVER_ERROR]
      
      default:
        return errorMessages[ErrorType.UNKNOWN_ERROR]
    }
  }

  /**
   * 显示错误通知
   */
  static showError(error: any, toast: any) {
    const errorInfo = this.parseError(error)
    
    toast({
      variant: "destructive",
      title: errorInfo.title,
      description: errorInfo.message,
      duration: errorInfo.retryable ? 5000 : 8000,
    })

    // 记录错误到控制台（开发环境）
    if (process.env.NODE_ENV === 'development') {
      console.error('Error details:', error)
    }

    return errorInfo
  }

  /**
   * 显示成功通知
   */
  static showSuccess(message: string, toast: any, description?: string) {
    toast({
      variant: "default",
      title: "操作成功",
      description: description || message,
      duration: 3000,
    })
  }

  /**
   * 显示警告通知
   */
  static showWarning(message: string, toast: any, description?: string) {
    toast({
      variant: "default",
      title: "注意",
      description: description || message,
      duration: 4000,
    })
  }
}

/**
 * 操作确认对话框配置
 */
export interface ConfirmationConfig {
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  variant?: 'default' | 'destructive'
}

export const confirmationConfigs = {
  deleteLiterature: {
    title: '确认删除文献',
    description: '此操作将永久删除选中的文献，无法恢复。您确定要继续吗？',
    confirmText: '确认删除',
    cancelText: '取消',
    variant: 'destructive' as const
  },
  batchDelete: {
    title: '批量删除确认',
    description: '您即将删除多篇文献，此操作无法撤销。请确认是否继续？',
    confirmText: '确认删除',
    cancelText: '取消',
    variant: 'destructive' as const
  },
  deleteProject: {
    title: '删除项目',
    description: '删除项目将同时删除所有相关文献和分析结果，此操作无法恢复。',
    confirmText: '确认删除',
    cancelText: '取消',
    variant: 'destructive' as const
  },
  resetSettings: {
    title: '重置设置',
    description: '这将恢复所有设置到默认值，您的自定义配置将丢失。',
    confirmText: '确认重置',
    cancelText: '取消',
    variant: 'default' as const
  }
}