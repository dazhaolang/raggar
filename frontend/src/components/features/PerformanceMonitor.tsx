/**
 * 性能监控组件
 */

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Activity, 
  Cpu, 
  MemoryStick, 
  Clock,
  TrendingUp,
  TrendingDown,
  X,
  RefreshCw
} from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { GlobalPerformanceMonitor } from '@/hooks/usePerformanceMonitor'

interface PerformanceMonitorProps {
  isVisible: boolean
  onToggleVisibility: (visible: boolean) => void
}

const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  isVisible,
  onToggleVisibility
}) => {
  const [performanceData, setPerformanceData] = useState<any>(null)
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null)

  // 获取性能数据
  const updatePerformanceData = React.useCallback(() => {
    const monitor = GlobalPerformanceMonitor.getInstance()
    const summary = monitor.getPerformanceSummary()
    
    // 获取浏览器性能数据
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    const memory = (performance as any).memory
    
    const data = {
      summary,
      browser: {
        loadTime: navigation ? navigation.loadEventEnd - navigation.loadEventStart : 0,
        domContentLoaded: navigation ? navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart : 0,
        firstPaint: 0,
        firstContentfulPaint: 0
      },
      memory: memory ? {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        limit: memory.jsHeapSizeLimit,
        usagePercentage: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100
      } : null,
      timestamp: Date.now()
    }

    // 获取Paint Timing
    const paintEntries = performance.getEntriesByType('paint')
    paintEntries.forEach(entry => {
      if (entry.name === 'first-paint') {
        data.browser.firstPaint = entry.startTime
      } else if (entry.name === 'first-contentful-paint') {
        data.browser.firstContentfulPaint = entry.startTime
      }
    })

    setPerformanceData(data)
  }, [])

  // 开始/停止监控
  useEffect(() => {
    if (isVisible) {
      updatePerformanceData()
      
      const interval = setInterval(updatePerformanceData, 2000) // 每2秒更新
      setRefreshInterval(interval)
      
      return () => {
        if (interval) {
          clearInterval(interval)
        }
      }
    } else {
      if (refreshInterval) {
        clearInterval(refreshInterval)
        setRefreshInterval(null)
      }
    }
  }, [isVisible, updatePerformanceData, refreshInterval])

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A': return 'text-green-600 bg-green-100'
      case 'B': return 'text-yellow-600 bg-yellow-100'
      case 'C': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(1)}ms`
    return `${(ms / 1000).toFixed(2)}s`
  }

  if (!isVisible || !performanceData) {
    return null
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 300 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 300 }}
        className="fixed top-4 right-4 z-50 w-80"
      >
        <Card className="shadow-2xl border-blue-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center text-lg">
                <Activity className="mr-2 h-5 w-5 text-blue-600" />
                性能监控
              </CardTitle>
              
              <div className="flex items-center space-x-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={updatePerformanceData}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
                
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onToggleVisibility(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* 组件性能 */}
            <div>
              <h4 className="font-semibold text-sm mb-2 flex items-center">
                <Cpu className="mr-2 h-4 w-4" />
                组件性能
              </h4>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span>活跃组件:</span>
                  <span className="font-medium">{performanceData.summary.totalComponents}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span>平均渲染时间:</span>
                  <div className="flex items-center space-x-2">
                    <span className="font-medium">
                      {formatTime(performanceData.summary.avgRenderTime)}
                    </span>
                    <Badge className={getGradeColor(
                      performanceData.summary.avgRenderTime < 16 ? 'A' : 
                      performanceData.summary.avgRenderTime < 33 ? 'B' : 'C'
                    )}>
                      {performanceData.summary.avgRenderTime < 16 ? 'A' : 
                       performanceData.summary.avgRenderTime < 33 ? 'B' : 'C'}
                    </Badge>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <span>总重渲染次数:</span>
                  <span className="font-medium">{performanceData.summary.totalReRenders}</span>
                </div>
              </div>

              {/* 慢组件警告 */}
              {performanceData.summary.slowComponents.length > 0 && (
                <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
                  <h5 className="font-medium text-yellow-800 text-xs mb-1">
                    ⚠️ 性能警告
                  </h5>
                  <div className="space-y-1">
                    {performanceData.summary.slowComponents.map((comp: any, index: number) => (
                      <div key={index} className="text-xs text-yellow-700">
                        {comp.name}: {formatTime(comp.renderTime)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 内存使用 */}
            {performanceData.memory && (
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center">
                  <MemoryStick className="mr-2 h-4 w-4" />
                  内存使用
                </h4>
                
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>已使用:</span>
                      <span className="font-medium">
                        {formatBytes(performanceData.memory.used)}
                      </span>
                    </div>
                    <Progress 
                      value={performanceData.memory.usagePercentage} 
                      className="h-2"
                    />
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>总计: {formatBytes(performanceData.memory.total)}</span>
                      <span>限制: {formatBytes(performanceData.memory.limit)}</span>
                    </div>
                  </div>

                  {performanceData.memory.usagePercentage > 80 && (
                    <div className="p-2 bg-red-50 border border-red-200 rounded">
                      <p className="text-xs text-red-700">
                        🚨 内存使用率过高，建议刷新页面
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 页面加载性能 */}
            <div>
              <h4 className="font-semibold text-sm mb-2 flex items-center">
                <Clock className="mr-2 h-4 w-4" />
                页面性能
              </h4>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>页面加载:</span>
                  <span className="font-medium">
                    {formatTime(performanceData.browser.loadTime)}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span>DOM解析:</span>
                  <span className="font-medium">
                    {formatTime(performanceData.browser.domContentLoaded)}
                  </span>
                </div>
                
                {performanceData.browser.firstContentfulPaint > 0 && (
                  <div className="flex justify-between">
                    <span>首次内容绘制:</span>
                    <span className="font-medium">
                      {formatTime(performanceData.browser.firstContentfulPaint)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 性能建议 */}
            <div className="pt-3 border-t">
              <h4 className="font-semibold text-sm mb-2">💡 性能建议</h4>
              <div className="space-y-1 text-xs text-gray-600">
                {performanceData.summary.avgRenderTime > 33 && (
                  <p>• 考虑使用React.memo优化组件渲染</p>
                )}
                {performanceData.summary.totalReRenders > 50 && (
                  <p>• 检查不必要的重渲染，优化依赖项</p>
                )}
                {performanceData.memory?.usagePercentage > 70 && (
                  <p>• 内存使用较高，考虑实现虚拟滚动</p>
                )}
                {performanceData.summary.slowComponents.length === 0 && 
                 performanceData.summary.avgRenderTime < 16 && (
                  <p className="text-green-600">✅ 性能表现良好</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  )
}

export default PerformanceMonitor