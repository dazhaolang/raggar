/**
 * 虚拟滚动Hook
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'

interface VirtualScrollOptions {
  itemHeight: number
  containerHeight: number
  overscan?: number
  threshold?: number
}

interface VirtualScrollResult {
  containerProps: {
    style: React.CSSProperties
    onScroll: (e: React.UIEvent<HTMLDivElement>) => void
  }
  visibleRange: {
    start: number
    end: number
  }
  totalHeight: number
  scrollTop: number
}

export const useVirtualScroll = <T>(
  items: T[],
  options: VirtualScrollOptions
): VirtualScrollResult => {
  const {
    itemHeight,
    containerHeight,
    overscan = 5,
    threshold = 0.8
  } = options

  const [scrollTop, setScrollTop] = useState(0)
  const scrollElementRef = useRef<HTMLDivElement>(null)

  // 计算可见范围
  const visibleRange = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan)
    const visibleCount = Math.ceil(containerHeight / itemHeight)
    const end = Math.min(items.length - 1, start + visibleCount + overscan * 2)

    return { start, end }
  }, [scrollTop, itemHeight, containerHeight, overscan, items.length])

  // 总高度
  const totalHeight = items.length * itemHeight

  // 滚动事件处理
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const scrollTop = e.currentTarget.scrollTop
    setScrollTop(scrollTop)

    // 检查是否需要加载更多数据
    const scrollPercentage = (scrollTop + containerHeight) / totalHeight
    if (scrollPercentage > threshold) {
      // 触发加载更多的回调
      const event = new CustomEvent('virtual-scroll-threshold', {
        detail: { scrollTop, scrollPercentage }
      })
      window.dispatchEvent(event)
    }
  }, [containerHeight, totalHeight, threshold])

  // 滚动到指定项目
  const scrollToItem = useCallback((index: number, alignment: 'start' | 'center' | 'end' = 'start') => {
    if (!scrollElementRef.current) return

    let scrollTop = index * itemHeight

    switch (alignment) {
      case 'center':
        scrollTop = scrollTop - containerHeight / 2 + itemHeight / 2
        break
      case 'end':
        scrollTop = scrollTop - containerHeight + itemHeight
        break
    }

    scrollTop = Math.max(0, Math.min(scrollTop, totalHeight - containerHeight))
    
    scrollElementRef.current.scrollTo({
      top: scrollTop,
      behavior: 'smooth'
    })
  }, [itemHeight, containerHeight, totalHeight])

  // 滚动到顶部
  const scrollToTop = useCallback(() => {
    if (scrollElementRef.current) {
      scrollElementRef.current.scrollTo({
        top: 0,
        behavior: 'smooth'
      })
    }
  }, [])

  // 滚动到底部
  const scrollToBottom = useCallback(() => {
    if (scrollElementRef.current) {
      scrollElementRef.current.scrollTo({
        top: totalHeight,
        behavior: 'smooth'
      })
    }
  }, [totalHeight])

  return {
    containerProps: {
      ref: scrollElementRef,
      style: {
        height: containerHeight,
        overflow: 'auto'
      },
      onScroll: handleScroll
    },
    visibleRange,
    totalHeight,
    scrollTop,
    scrollToItem,
    scrollToTop,
    scrollToBottom
  }
}

// 无限滚动Hook
export const useInfiniteScroll = <T>(
  loadMore: () => Promise<void>,
  hasMore: boolean,
  isLoading: boolean,
  threshold: number = 0.8
) => {
  const [isFetching, setIsFetching] = useState(false)
  const observerRef = useRef<IntersectionObserver | null>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  // 加载更多数据
  const handleLoadMore = useCallback(async () => {
    if (isFetching || isLoading || !hasMore) return

    setIsFetching(true)
    try {
      await loadMore()
    } catch (error) {
      console.error('Failed to load more data:', error)
    } finally {
      setIsFetching(false)
    }
  }, [isFetching, isLoading, hasMore, loadMore])

  // 设置Intersection Observer
  useEffect(() => {
    if (!sentinelRef.current) return

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !isFetching && !isLoading) {
          handleLoadMore()
        }
      },
      { threshold }
    )

    observerRef.current.observe(sentinelRef.current)

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
      }
    }
  }, [hasMore, isFetching, isLoading, handleLoadMore, threshold])

  return {
    sentinelRef,
    isFetching: isFetching || isLoading,
    loadMore: handleLoadMore
  }
}

// 防抖搜索Hook
export const useDebouncedSearch = (
  searchFn: (query: string) => void,
  delay: number = 300
) => {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const timeoutRef = useRef<NodeJS.Timeout>()

  // 防抖处理
  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = setTimeout(() => {
      setDebouncedQuery(query)
    }, delay)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [query, delay])

  // 执行搜索
  useEffect(() => {
    if (debouncedQuery !== query) return // 还在防抖中
    
    searchFn(debouncedQuery)
  }, [debouncedQuery, searchFn, query])

  return {
    query,
    setQuery,
    debouncedQuery,
    isDebouncing: query !== debouncedQuery
  }
}

// 性能优化的组件渲染Hook
export const useOptimizedRender = <T>(
  data: T[],
  renderFn: (item: T, index: number) => React.ReactNode,
  dependencies: React.DependencyList = []
) => {
  // 使用useMemo缓存渲染结果
  const renderedItems = useMemo(() => {
    return data.map((item, index) => ({
      id: (item as any).id || index,
      content: renderFn(item, index)
    }))
  }, [data, renderFn, ...dependencies])

  // 分批渲染（避免阻塞UI）
  const [visibleCount, setVisibleCount] = useState(Math.min(20, data.length))

  useEffect(() => {
    if (visibleCount < data.length) {
      const timer = setTimeout(() => {
        setVisibleCount(prev => Math.min(prev + 10, data.length))
      }, 16) // 下一帧渲染

      return () => clearTimeout(timer)
    }
  }, [visibleCount, data.length])

  return {
    renderedItems: renderedItems.slice(0, visibleCount),
    isFullyRendered: visibleCount >= data.length,
    renderProgress: data.length > 0 ? (visibleCount / data.length) * 100 : 100
  }
}