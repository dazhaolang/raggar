/**
 * 离线状态指示器
 */

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { WifiOff, Wifi, AlertTriangle, CheckCircle } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { OfflineDetector } from '@/utils/pwa'

interface OfflineIndicatorProps {
  offlineDetector: OfflineDetector
}

const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ offlineDetector }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [showReconnectedMessage, setShowReconnectedMessage] = useState(false)
  const [offlineStartTime, setOfflineStartTime] = useState<Date | null>(null)

  useEffect(() => {
    const unsubscribe = offlineDetector.onStatusChange((online) => {
      setIsOnline(online)
      
      if (online) {
        // 网络恢复
        if (offlineStartTime) {
          setShowReconnectedMessage(true)
          setTimeout(() => setShowReconnectedMessage(false), 3000)
          setOfflineStartTime(null)
        }
      } else {
        // 网络断开
        setOfflineStartTime(new Date())
        setShowReconnectedMessage(false)
      }
    })

    return unsubscribe
  }, [offlineDetector, offlineStartTime])

  const getOfflineDuration = () => {
    if (!offlineStartTime) return ''
    
    const now = new Date()
    const diffMs = now.getTime() - offlineStartTime.getTime()
    const diffSeconds = Math.floor(diffMs / 1000)
    const diffMinutes = Math.floor(diffSeconds / 60)
    
    if (diffMinutes > 0) {
      return `${diffMinutes}分${diffSeconds % 60}秒`
    }
    return `${diffSeconds}秒`
  }

  const handleRetry = () => {
    window.location.reload()
  }

  return (
    <>
      {/* 离线状态横幅 */}
      <AnimatePresence>
        {!isOnline && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-0 left-0 right-0 z-50 bg-red-500 text-white"
          >
            <div className="container mx-auto px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <WifiOff className="h-5 w-5" />
                  <div>
                    <span className="font-medium">网络连接已断开</span>
                    {offlineStartTime && (
                      <span className="ml-2 text-red-100 text-sm">
                        已离线 {getOfflineDuration()}
                      </span>
                    )}
                  </div>
                </div>
                
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleRetry}
                  className="text-white hover:bg-red-600"
                >
                  重试连接
                </Button>
              </div>
              
              <div className="mt-2 text-sm text-red-100">
                💡 您可以继续浏览已缓存的内容，网络恢复后数据将自动同步
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 网络恢复提示 */}
      <AnimatePresence>
        {showReconnectedMessage && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="fixed top-20 right-4 z-50"
          >
            <Card className="shadow-lg border-green-200 bg-green-50">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-green-800">网络已恢复</h4>
                    <p className="text-sm text-green-700">
                      数据正在同步中...
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 网络状态指示器（右下角） */}
      <div className="fixed bottom-4 right-4 z-40">
        <motion.div
          animate={{
            scale: isOnline ? 0 : 1,
            opacity: isOnline ? 0 : 1
          }}
          transition={{ duration: 0.3 }}
        >
          <Card className="shadow-lg border-orange-200 bg-orange-50">
            <CardContent className="p-3">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                <span className="text-sm font-medium text-orange-800">
                  离线模式
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </>
  )
}

export default OfflineIndicator