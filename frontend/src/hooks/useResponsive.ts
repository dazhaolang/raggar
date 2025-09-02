/**
 * 响应式设计Hook
 */

import { useState, useEffect } from 'react'

interface BreakpointConfig {
  sm: number  // 640px
  md: number  // 768px
  lg: number  // 1024px
  xl: number  // 1280px
  '2xl': number // 1536px
}

const defaultBreakpoints: BreakpointConfig = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536
}

export type BreakpointKey = keyof BreakpointConfig

export const useResponsive = (breakpoints: Partial<BreakpointConfig> = {}) => {
  const config = { ...defaultBreakpoints, ...breakpoints }
  
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768
  })

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight
      })
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // 检查是否匹配特定断点
  const isBreakpoint = (breakpoint: BreakpointKey): boolean => {
    return windowSize.width >= config[breakpoint]
  }

  // 获取当前断点
  const getCurrentBreakpoint = (): BreakpointKey => {
    if (windowSize.width >= config['2xl']) return '2xl'
    if (windowSize.width >= config.xl) return 'xl'
    if (windowSize.width >= config.lg) return 'lg'
    if (windowSize.width >= config.md) return 'md'
    if (windowSize.width >= config.sm) return 'sm'
    return 'sm'
  }

  // 检查是否为移动端
  const isMobile = windowSize.width < config.md

  // 检查是否为平板
  const isTablet = windowSize.width >= config.md && windowSize.width < config.lg

  // 检查是否为桌面端
  const isDesktop = windowSize.width >= config.lg

  // 检查屏幕方向
  const isLandscape = windowSize.width > windowSize.height

  // 检查是否为触摸设备
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0

  return {
    windowSize,
    isBreakpoint,
    getCurrentBreakpoint: getCurrentBreakpoint(),
    isMobile,
    isTablet,
    isDesktop,
    isLandscape,
    isTouchDevice,
    
    // 便捷的断点检查
    sm: isBreakpoint('sm'),
    md: isBreakpoint('md'),
    lg: isBreakpoint('lg'),
    xl: isBreakpoint('xl'),
    '2xl': isBreakpoint('2xl')
  }
}

// 移动端手势Hook
export const useMobileGestures = () => {
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null)
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null)

  const minSwipeDistance = 50

  const onTouchStart = (e: TouchEvent) => {
    setTouchEnd(null)
    setTouchStart({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY
    })
  }

  const onTouchMove = (e: TouchEvent) => {
    setTouchEnd({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY
    })
  }

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return
    
    const distanceX = touchStart.x - touchEnd.x
    const distanceY = touchStart.y - touchEnd.y
    const isLeftSwipe = distanceX > minSwipeDistance
    const isRightSwipe = distanceX < -minSwipeDistance
    const isUpSwipe = distanceY > minSwipeDistance
    const isDownSwipe = distanceY < -minSwipeDistance

    return {
      isLeftSwipe,
      isRightSwipe,
      isUpSwipe,
      isDownSwipe,
      distanceX: Math.abs(distanceX),
      distanceY: Math.abs(distanceY)
    }
  }

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd
  }
}

// 移动端优化Hook
export const useMobileOptimization = () => {
  const { isMobile, isTouchDevice } = useResponsive()
  
  useEffect(() => {
    if (isMobile) {
      // 禁用双击缩放
      document.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) {
          e.preventDefault()
        }
      }, { passive: false })

      // 禁用长按选择
      document.addEventListener('selectstart', (e) => {
        if (isTouchDevice) {
          e.preventDefault()
        }
      })

      // 优化滚动性能
      document.body.style.webkitOverflowScrolling = 'touch'
      document.body.style.overflowScrolling = 'touch'
    }

    return () => {
      // 清理事件监听器
      document.removeEventListener('touchstart', () => {})
      document.removeEventListener('selectstart', () => {})
    }
  }, [isMobile, isTouchDevice])

  // 移动端专用样式类
  const mobileClasses = {
    container: isMobile ? 'px-4 py-2' : 'px-6 py-4',
    card: isMobile ? 'p-4 rounded-lg' : 'p-6 rounded-xl',
    button: isMobile ? 'h-12 px-4 text-base' : 'h-10 px-4 text-sm',
    input: isMobile ? 'h-12 text-base' : 'h-10 text-sm',
    text: {
      title: isMobile ? 'text-2xl' : 'text-3xl',
      subtitle: isMobile ? 'text-lg' : 'text-xl',
      body: isMobile ? 'text-base' : 'text-sm'
    }
  }

  return {
    isMobile,
    isTouchDevice,
    mobileClasses
  }
}