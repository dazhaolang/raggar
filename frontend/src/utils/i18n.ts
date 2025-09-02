/**
 * 国际化配置
 */

import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import Backend from 'i18next-http-backend'

// 支持的语言
export const SUPPORTED_LANGUAGES = {
  zh: {
    name: '中文',
    nativeName: '中文',
    flag: '🇨🇳'
  },
  en: {
    name: 'English',
    nativeName: 'English',
    flag: '🇺🇸'
  }
} as const

export type SupportedLanguage = keyof typeof SUPPORTED_LANGUAGES

// 初始化i18n
i18n
  .use(Backend) // 从public/locales加载翻译文件
  .use(LanguageDetector) // 自动检测用户语言
  .use(initReactI18next) // 绑定React
  .init({
    // 默认语言
    fallbackLng: 'zh',
    
    // 调试模式
    debug: process.env.NODE_ENV === 'development',
    
    // 命名空间
    defaultNS: 'common',
    ns: ['common'],
    
    // 语言检测配置
    detection: {
      // 检测顺序
      order: ['localStorage', 'navigator', 'htmlTag'],
      
      // 缓存用户语言选择
      caches: ['localStorage'],
      
      // localStorage键名
      lookupLocalStorage: 'i18nextLng',
      
      // 检查白名单
      checkWhitelist: true
    },
    
    // 后端配置
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
      
      // 请求配置
      requestOptions: {
        cache: 'default'
      }
    },
    
    // React配置
    react: {
      // 等待翻译加载完成
      useSuspense: false,
      
      // 绑定事件
      bindI18n: 'languageChanged',
      bindI18nStore: '',
      
      // 转义HTML
      transSupportBasicHtmlNodes: true,
      transKeepBasicHtmlNodesFor: ['br', 'strong', 'i', 'em']
    },
    
    // 插值配置
    interpolation: {
      escapeValue: false // React已经处理了XSS
    },
    
    // 白名单语言
    whitelist: Object.keys(SUPPORTED_LANGUAGES),
    
    // 资源配置
    resources: undefined // 使用backend加载
  })

// 语言切换函数
export const changeLanguage = async (language: SupportedLanguage): Promise<void> => {
  try {
    await i18n.changeLanguage(language)
    
    // 更新HTML lang属性
    document.documentElement.lang = language
    
    // 更新页面方向（未来支持RTL语言时使用）
    document.documentElement.dir = 'ltr'
    
    console.log(`Language changed to: ${language}`)
  } catch (error) {
    console.error('Failed to change language:', error)
  }
}

// 获取当前语言
export const getCurrentLanguage = (): SupportedLanguage => {
  return i18n.language as SupportedLanguage || 'zh'
}

// 获取语言信息
export const getLanguageInfo = (language: SupportedLanguage) => {
  return SUPPORTED_LANGUAGES[language]
}

// 格式化数字（本地化）
export const formatNumber = (number: number, language?: SupportedLanguage): string => {
  const lang = language || getCurrentLanguage()
  
  const localeMap: Record<SupportedLanguage, string> = {
    zh: 'zh-CN',
    en: 'en-US'
  }
  
  return new Intl.NumberFormat(localeMap[lang]).format(number)
}

// 格式化日期（本地化）
export const formatDate = (
  date: Date | string,
  options?: Intl.DateTimeFormatOptions,
  language?: SupportedLanguage
): string => {
  const lang = language || getCurrentLanguage()
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  const localeMap: Record<SupportedLanguage, string> = {
    zh: 'zh-CN',
    en: 'en-US'
  }
  
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }
  
  return new Intl.DateTimeFormat(
    localeMap[lang], 
    { ...defaultOptions, ...options }
  ).format(dateObj)
}

// 格式化相对时间
export const formatRelativeTime = (
  date: Date | string,
  language?: SupportedLanguage
): string => {
  const lang = language || getCurrentLanguage()
  const dateObj = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  
  const diffMs = now.getTime() - dateObj.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffMinutes = Math.floor(diffMs / (1000 * 60))
  
  const localeMap: Record<SupportedLanguage, string> = {
    zh: 'zh-CN',
    en: 'en-US'
  }
  
  // 使用Intl.RelativeTimeFormat
  const rtf = new Intl.RelativeTimeFormat(localeMap[lang], { numeric: 'auto' })
  
  if (diffDays > 0) {
    return rtf.format(-diffDays, 'day')
  } else if (diffHours > 0) {
    return rtf.format(-diffHours, 'hour')
  } else if (diffMinutes > 0) {
    return rtf.format(-diffMinutes, 'minute')
  } else {
    return lang === 'zh' ? '刚刚' : 'just now'
  }
}

// 格式化文件大小
export const formatFileSize = (
  bytes: number,
  language?: SupportedLanguage
): string => {
  const lang = language || getCurrentLanguage()
  
  if (bytes === 0) return lang === 'zh' ? '0 字节' : '0 Bytes'
  
  const k = 1024
  const sizes = lang === 'zh' 
    ? ['字节', 'KB', 'MB', 'GB', 'TB']
    : ['Bytes', 'KB', 'MB', 'GB', 'TB']
  
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  const size = parseFloat((bytes / Math.pow(k, i)).toFixed(2))
  
  return `${formatNumber(size, language)} ${sizes[i]}`
}

// 验证翻译键是否存在
export const hasTranslation = (key: string, namespace?: string): boolean => {
  return i18n.exists(key, { ns: namespace })
}

// 获取所有可用的语言
export const getAvailableLanguages = () => {
  return Object.entries(SUPPORTED_LANGUAGES).map(([code, info]) => ({
    code: code as SupportedLanguage,
    ...info
  }))
}

export default i18n