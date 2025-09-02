/**
 * 缓存优化的API服务
 */

import { useDataCache } from '@/hooks/useVirtualizedData'
import { Literature, Project, Task } from '@/types'
import { literatureAPI, projectAPI, analysisAPI } from './api'

// 缓存键生成器
const generateCacheKey = (endpoint: string, params?: any): string => {
  const paramStr = params ? JSON.stringify(params) : ''
  return `${endpoint}_${btoa(paramStr).replace(/[^a-zA-Z0-9]/g, '')}`
}

// 缓存配置
const CACHE_CONFIG = {
  SHORT: 2 * 60 * 1000,      // 2分钟 - 频繁变化的数据
  MEDIUM: 10 * 60 * 1000,    // 10分钟 - 中等变化的数据
  LONG: 60 * 60 * 1000,      // 1小时 - 较少变化的数据
  PERSISTENT: 24 * 60 * 60 * 1000 // 24小时 - 基本不变的数据
}

export class CachedAPIService {
  private static literatureCache = new Map<string, { data: any; timestamp: number }>()
  private static projectCache = new Map<string, { data: any; timestamp: number }>()
  private static analysisCache = new Map<string, { data: any; timestamp: number }>()

  // 通用缓存方法
  private static async getCachedData<T>(
    cache: Map<string, { data: T; timestamp: number }>,
    key: string,
    fetchFn: () => Promise<T>,
    ttl: number
  ): Promise<T> {
    const cached = cache.get(key)
    
    // 检查缓存是否有效
    if (cached && Date.now() - cached.timestamp < ttl) {
      console.log(`📦 Cache hit: ${key}`)
      return cached.data
    }

    // 缓存未命中或过期，从API获取
    console.log(`🌐 Cache miss: ${key}`)
    try {
      const data = await fetchFn()
      
      // 更新缓存
      cache.set(key, {
        data,
        timestamp: Date.now()
      })
      
      // 清理过期缓存
      this.cleanupExpiredCache(cache, ttl)
      
      return data
    } catch (error) {
      // 如果API调用失败，尝试返回过期的缓存数据
      if (cached) {
        console.log(`⚠️ API failed, returning stale cache: ${key}`)
        return cached.data
      }
      throw error
    }
  }

  // 清理过期缓存
  private static cleanupExpiredCache(
    cache: Map<string, { data: any; timestamp: number }>,
    ttl: number
  ) {
    const now = Date.now()
    const keysToDelete: string[] = []
    
    cache.forEach((value, key) => {
      if (now - value.timestamp > ttl * 2) { // 超过2倍TTL才清理
        keysToDelete.push(key)
      }
    })
    
    keysToDelete.forEach(key => cache.delete(key))
    
    if (keysToDelete.length > 0) {
      console.log(`🧹 Cleaned up ${keysToDelete.length} expired cache entries`)
    }
  }

  // 文献相关API缓存
  static async getProjectLiterature(
    projectId: number, 
    page: number = 1, 
    pageSize: number = 20
  ): Promise<Literature[]> {
    const key = generateCacheKey('project_literature', { projectId, page, pageSize })
    
    return this.getCachedData(
      this.literatureCache,
      key,
      () => literatureAPI.getProjectLiterature(projectId, page, pageSize),
      CACHE_CONFIG.MEDIUM
    )
  }

  static async getLiteratureStatistics(projectId: number) {
    const key = generateCacheKey('literature_statistics', { projectId })
    
    return this.getCachedData(
      this.literatureCache,
      key,
      () => literatureAPI.getStatistics(projectId),
      CACHE_CONFIG.SHORT // 统计数据变化较快
    )
  }

  // 项目相关API缓存
  static async getProjectList(): Promise<Project[]> {
    const key = 'project_list'
    
    return this.getCachedData(
      this.projectCache,
      key,
      () => projectAPI.list(),
      CACHE_CONFIG.MEDIUM
    )
  }

  static async getProject(projectId: number): Promise<Project> {
    const key = generateCacheKey('project_detail', { projectId })
    
    return this.getCachedData(
      this.projectCache,
      key,
      () => projectAPI.get(projectId),
      CACHE_CONFIG.LONG
    )
  }

  // 分析相关API缓存
  static async getMainExperience(projectId: number) {
    const key = generateCacheKey('main_experience', { projectId })
    
    return this.getCachedData(
      this.analysisCache,
      key,
      () => analysisAPI.getMainExperience(projectId),
      CACHE_CONFIG.LONG // 主经验变化较少
    )
  }

  static async getExperienceBooks(projectId: number) {
    const key = generateCacheKey('experience_books', { projectId })
    
    return this.getCachedData(
      this.analysisCache,
      key,
      () => analysisAPI.getExperienceBooks(projectId),
      CACHE_CONFIG.MEDIUM
    )
  }

  // 缓存管理方法
  static invalidateCache(pattern?: string) {
    const caches = [this.literatureCache, this.projectCache, this.analysisCache]
    
    if (pattern) {
      // 按模式清理缓存
      caches.forEach(cache => {
        const keysToDelete: string[] = []
        cache.forEach((_, key) => {
          if (key.includes(pattern)) {
            keysToDelete.push(key)
          }
        })
        keysToDelete.forEach(key => cache.delete(key))
      })
      
      console.log(`🧹 Invalidated cache entries matching: ${pattern}`)
    } else {
      // 清理所有缓存
      caches.forEach(cache => cache.clear())
      console.log('🧹 Cleared all caches')
    }
  }

  static getCacheStats() {
    return {
      literature: {
        size: this.literatureCache.size,
        keys: Array.from(this.literatureCache.keys())
      },
      project: {
        size: this.projectCache.size,
        keys: Array.from(this.projectCache.keys())
      },
      analysis: {
        size: this.analysisCache.size,
        keys: Array.from(this.analysisCache.keys())
      },
      total: this.literatureCache.size + this.projectCache.size + this.analysisCache.size
    }
  }

  // 预加载数据
  static async preloadData(projectId: number) {
    console.log(`🚀 Preloading data for project ${projectId}`)
    
    try {
      // 并行预加载关键数据
      await Promise.all([
        this.getProject(projectId),
        this.getLiteratureStatistics(projectId),
        this.getProjectLiterature(projectId, 1, 20),
        this.getMainExperience(projectId).catch(() => null), // 可能不存在
        this.getExperienceBooks(projectId).catch(() => null)  // 可能不存在
      ])
      
      console.log(`✅ Preloading completed for project ${projectId}`)
    } catch (error) {
      console.error(`❌ Preloading failed for project ${projectId}:`, error)
    }
  }
}

// React Query缓存配置优化
export const optimizedQueryConfig = {
  // 默认配置
  defaultOptions: {
    queries: {
      staleTime: CACHE_CONFIG.MEDIUM,
      cacheTime: CACHE_CONFIG.LONG,
      retry: 2,
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: true
    },
    mutations: {
      retry: 1,
      onSuccess: () => {
        // 成功后清理相关缓存
        CachedAPIService.invalidateCache()
      }
    }
  },

  // 特定查询的配置
  queryConfigs: {
    // 用户信息 - 长期缓存
    userProfile: {
      staleTime: CACHE_CONFIG.LONG,
      cacheTime: CACHE_CONFIG.PERSISTENT
    },
    
    // 项目列表 - 中期缓存
    projectList: {
      staleTime: CACHE_CONFIG.MEDIUM,
      cacheTime: CACHE_CONFIG.LONG
    },
    
    // 文献列表 - 短期缓存
    literatureList: {
      staleTime: CACHE_CONFIG.SHORT,
      cacheTime: CACHE_CONFIG.MEDIUM
    },
    
    // 统计数据 - 很短缓存
    statistics: {
      staleTime: CACHE_CONFIG.SHORT / 2,
      cacheTime: CACHE_CONFIG.SHORT
    },
    
    // 主经验 - 长期缓存
    mainExperience: {
      staleTime: CACHE_CONFIG.LONG,
      cacheTime: CACHE_CONFIG.PERSISTENT
    }
  }
}