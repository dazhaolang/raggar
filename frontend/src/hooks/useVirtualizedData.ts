/**
 * 虚拟化数据管理Hook
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { useQuery, useInfiniteQuery } from '@tanstack/react-query'

interface VirtualizedDataOptions<T> {
  queryKey: string[]
  queryFn: (page: number, pageSize: number) => Promise<{
    items: T[]
    total: number
    hasMore: boolean
  }>
  pageSize?: number
  enabled?: boolean
  staleTime?: number
  cacheTime?: number
}

export const useVirtualizedData = <T extends { id: number }>({
  queryKey,
  queryFn,
  pageSize = 20,
  enabled = true,
  staleTime = 5 * 60 * 1000, // 5分钟
  cacheTime = 10 * 60 * 1000  // 10分钟
}: VirtualizedDataOptions<T>) => {
  const [allItems, setAllItems] = useState<T[]>([])
  const loadedPages = useRef(new Set<number>())

  // 使用无限查询
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    error
  } = useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam = 1 }) => {
      const result = await queryFn(pageParam, pageSize)
      return {
        ...result,
        page: pageParam
      }
    },
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.hasMore ? allPages.length + 1 : undefined
    },
    enabled,
    staleTime,
    cacheTime
  })

  // 合并所有页面的数据
  useEffect(() => {
    if (data?.pages) {
      const newItems: T[] = []
      
      data.pages.forEach(page => {
        newItems.push(...page.items)
      })
      
      setAllItems(newItems)
    }
  }, [data])

  // 预加载下一页
  const loadNextPage = useCallback(async () => {
    if (hasNextPage && !isFetchingNextPage) {
      await fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  // 检查是否需要加载更多数据
  const checkShouldLoadMore = useCallback((visibleStopIndex: number) => {
    const threshold = Math.max(5, pageSize * 0.5) // 阈值
    const shouldLoad = visibleStopIndex >= allItems.length - threshold
    
    if (shouldLoad && hasNextPage && !isFetchingNextPage) {
      loadNextPage()
    }
  }, [allItems.length, hasNextPage, isFetchingNextPage, loadNextPage, pageSize])

  // 获取项目数据（支持延迟加载）
  const getItem = useCallback((index: number): T | null => {
    return allItems[index] || null
  }, [allItems])

  // 批量获取项目
  const getItems = useCallback((startIndex: number, endIndex: number): T[] => {
    return allItems.slice(startIndex, endIndex + 1)
  }, [allItems])

  // 刷新数据
  const refresh = useCallback(() => {
    loadedPages.current.clear()
    setAllItems([])
    // 这里应该调用query的refetch方法
  }, [])

  // 总数统计
  const totalCount = data?.pages[0]?.total || allItems.length

  return {
    // 数据
    items: allItems,
    totalCount,
    
    // 加载状态
    isLoading,
    isError,
    error,
    hasNextPage,
    isLoadingMore: isFetchingNextPage,
    
    // 操作方法
    loadNextPage,
    getItem,
    getItems,
    refresh,
    checkShouldLoadMore,
    
    // 性能指标
    loadedItemCount: allItems.length,
    cacheHitRate: loadedPages.current.size > 0 ? allItems.length / (loadedPages.current.size * pageSize) : 0
  }
}

// 图片懒加载Hook
export const useLazyImage = (src: string, threshold = 0.1) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsLoading(true)
          setHasError(false)
          
          const img = new Image()
          img.onload = () => {
            setImageSrc(src)
            setIsLoading(false)
          }
          img.onerror = () => {
            setHasError(true)
            setIsLoading(false)
          }
          img.src = src
          
          observer.disconnect()
        }
      },
      { threshold }
    )

    if (imgRef.current) {
      observer.observe(imgRef.current)
    }

    return () => observer.disconnect()
  }, [src, threshold])

  return {
    imgRef,
    imageSrc,
    isLoading,
    hasError
  }
}

// 缓存管理Hook
export const useDataCache = <T>(key: string, ttl: number = 5 * 60 * 1000) => {
  const [cache, setCache] = useState<Map<string, { data: T; timestamp: number }>>(new Map())

  // 获取缓存数据
  const getCachedData = useCallback((cacheKey: string): T | null => {
    const cached = cache.get(cacheKey)
    
    if (!cached) return null
    
    // 检查是否过期
    if (Date.now() - cached.timestamp > ttl) {
      cache.delete(cacheKey)
      setCache(new Map(cache))
      return null
    }
    
    return cached.data
  }, [cache, ttl])

  // 设置缓存数据
  const setCachedData = useCallback((cacheKey: string, data: T) => {
    const newCache = new Map(cache)
    newCache.set(cacheKey, {
      data,
      timestamp: Date.now()
    })
    setCache(newCache)
  }, [cache])

  // 清除缓存
  const clearCache = useCallback((cacheKey?: string) => {
    if (cacheKey) {
      const newCache = new Map(cache)
      newCache.delete(cacheKey)
      setCache(newCache)
    } else {
      setCache(new Map())
    }
  }, [cache])

  // 清理过期缓存
  const cleanupExpiredCache = useCallback(() => {
    const now = Date.now()
    const newCache = new Map()
    
    cache.forEach((value, key) => {
      if (now - value.timestamp <= ttl) {
        newCache.set(key, value)
      }
    })
    
    setCache(newCache)
  }, [cache, ttl])

  // 定期清理过期缓存
  useEffect(() => {
    const interval = setInterval(cleanupExpiredCache, ttl)
    return () => clearInterval(interval)
  }, [cleanupExpiredCache, ttl])

  return {
    getCachedData,
    setCachedData,
    clearCache,
    cacheSize: cache.size
  }
}