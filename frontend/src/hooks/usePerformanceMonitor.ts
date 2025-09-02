/**
 * 性能监控Hook
 */

import { useState, useEffect, useCallback, useRef } from 'react'

interface PerformanceMetrics {
  renderTime: number
  memoryUsage?: number
  componentCount: number
  reRenderCount: number
  lastUpdateTime: number
}

interface PerformanceMonitorOptions {
  trackRenders?: boolean
  trackMemory?: boolean
  logThreshold?: number // 超过此时间(ms)才记录
}

export const usePerformanceMonitor = (
  componentName: string,
  options: PerformanceMonitorOptions = {}
) => {
  const {
    trackRenders = true,
    trackMemory = false,
    logThreshold = 16 // 16ms (60fps)
  } = options

  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    renderTime: 0,
    componentCount: 0,
    reRenderCount: 0,
    lastUpdateTime: Date.now()
  })

  const renderStartTime = useRef<number>(0)
  const renderCount = useRef<number>(0)
  const isFirstRender = useRef<boolean>(true)

  // 开始性能测量
  const startMeasurement = useCallback(() => {
    if (trackRenders) {
      renderStartTime.current = performance.now()
    }
  }, [trackRenders])

  // 结束性能测量
  const endMeasurement = useCallback(() => {
    if (trackRenders && renderStartTime.current > 0) {
      const renderTime = performance.now() - renderStartTime.current
      renderCount.current += 1

      // 更新指标
      setMetrics(prev => {
        const newMetrics = {
          ...prev,
          renderTime,
          reRenderCount: renderCount.current,
          lastUpdateTime: Date.now()
        }

        // 记录性能数据
        if (renderTime > logThreshold) {
          console.warn(`[Performance] ${componentName} 渲染时间: ${renderTime.toFixed(2)}ms`)
        }

        return newMetrics
      })

      renderStartTime.current = 0
    }
  }, [trackRenders, componentName, logThreshold])

  // 获取内存使用情况
  const getMemoryUsage = useCallback(() => {
    if (trackMemory && 'memory' in performance) {
      const memory = (performance as any).memory
      return {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        limit: memory.jsHeapSizeLimit
      }
    }
    return null
  }, [trackMemory])

  // 组件挂载时开始测量
  useEffect(() => {
    if (isFirstRender.current) {
      startMeasurement()
      isFirstRender.current = false
    }
    
    return () => {
      endMeasurement()
    }
  })

  // 定期更新内存使用情况
  useEffect(() => {
    if (trackMemory) {
      const interval = setInterval(() => {
        const memoryInfo = getMemoryUsage()
        if (memoryInfo) {
          setMetrics(prev => ({
            ...prev,
            memoryUsage: memoryInfo.used
          }))
        }
      }, 5000) // 每5秒更新一次

      return () => clearInterval(interval)
    }
  }, [trackMemory, getMemoryUsage])

  // 重置指标
  const resetMetrics = useCallback(() => {
    renderCount.current = 0
    setMetrics({
      renderTime: 0,
      componentCount: 0,
      reRenderCount: 0,
      lastUpdateTime: Date.now()
    })
  }, [])

  // 获取性能报告
  const getPerformanceReport = useCallback(() => {
    const memoryInfo = getMemoryUsage()
    
    return {
      component: componentName,
      metrics,
      memory: memoryInfo,
      timestamp: new Date().toISOString(),
      
      // 性能评估
      performance: {
        renderingGrade: metrics.renderTime < 16 ? 'A' : metrics.renderTime < 33 ? 'B' : 'C',
        memoryGrade: memoryInfo 
          ? (memoryInfo.used / memoryInfo.limit < 0.5 ? 'A' : memoryInfo.used / memoryInfo.limit < 0.8 ? 'B' : 'C')
          : 'N/A',
        reRenderFrequency: renderCount.current > 10 ? 'High' : renderCount.current > 5 ? 'Medium' : 'Low'
      }
    }
  }, [componentName, metrics, getMemoryUsage])

  return {
    metrics,
    startMeasurement,
    endMeasurement,
    resetMetrics,
    getPerformanceReport,
    
    // 便捷的性能检查
    isPerformant: metrics.renderTime < logThreshold,
    renderGrade: metrics.renderTime < 16 ? 'A' : metrics.renderTime < 33 ? 'B' : 'C'
  }
}

// 全局性能监控
export class GlobalPerformanceMonitor {
  private static instance: GlobalPerformanceMonitor
  private metrics: Map<string, PerformanceMetrics> = new Map()
  private observers: Array<(metrics: Map<string, PerformanceMetrics>) => void> = []

  static getInstance(): GlobalPerformanceMonitor {
    if (!GlobalPerformanceMonitor.instance) {
      GlobalPerformanceMonitor.instance = new GlobalPerformanceMonitor()
    }
    return GlobalPerformanceMonitor.instance
  }

  // 注册组件指标
  registerComponent(name: string, metrics: PerformanceMetrics) {
    this.metrics.set(name, metrics)
    this.notifyObservers()
  }

  // 获取所有指标
  getAllMetrics(): Map<string, PerformanceMetrics> {
    return new Map(this.metrics)
  }

  // 获取性能摘要
  getPerformanceSummary() {
    const components = Array.from(this.metrics.entries())
    
    if (components.length === 0) {
      return {
        totalComponents: 0,
        avgRenderTime: 0,
        slowComponents: [],
        totalReRenders: 0
      }
    }

    const avgRenderTime = components.reduce((sum, [, metrics]) => sum + metrics.renderTime, 0) / components.length
    const slowComponents = components
      .filter(([, metrics]) => metrics.renderTime > 33) // 超过33ms认为慢
      .map(([name, metrics]) => ({ name, renderTime: metrics.renderTime }))
    const totalReRenders = components.reduce((sum, [, metrics]) => sum + metrics.reRenderCount, 0)

    return {
      totalComponents: components.length,
      avgRenderTime,
      slowComponents,
      totalReRenders
    }
  }

  // 添加观察者
  addObserver(callback: (metrics: Map<string, PerformanceMetrics>) => void) {
    this.observers.push(callback)
    
    return () => {
      const index = this.observers.indexOf(callback)
      if (index > -1) {
        this.observers.splice(index, 1)
      }
    }
  }

  private notifyObservers() {
    this.observers.forEach(callback => callback(this.metrics))
  }

  // 清理指标
  cleanup() {
    this.metrics.clear()
    this.observers = []
  }
}