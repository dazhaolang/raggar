/**
 * PWA安装提示组件
 */

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Download, X, Smartphone, Monitor } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { PWAInstallPrompt as PWAInstallPromptClass } from '@/utils/pwa'

interface PWAInstallPromptProps {
  installPrompt: PWAInstallPromptClass
}

const PWAInstallPrompt: React.FC<PWAInstallPromptProps> = ({ installPrompt }) => {
  const [showPrompt, setShowPrompt] = useState(false)
  const [isInstalling, setIsInstalling] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // 检查是否已安装或已关闭提示
    const isDismissed = localStorage.getItem('pwa-install-dismissed') === 'true'
    const isInstalled = installPrompt.isAppInstalled()
    
    if (!isDismissed && !isInstalled) {
      // 延迟显示安装提示
      const timer = setTimeout(() => {
        if (installPrompt.canInstall()) {
          setShowPrompt(true)
        }
      }, 5000) // 5秒后显示
      
      return () => clearTimeout(timer)
    }
  }, [installPrompt])

  const handleInstall = async () => {
    setIsInstalling(true)
    
    try {
      const installed = await installPrompt.showInstallPrompt()
      
      if (installed) {
        setShowPrompt(false)
        // 可以显示成功消息
      }
    } catch (error) {
      console.error('PWA installation failed:', error)
    } finally {
      setIsInstalling(false)
    }
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    setDismissed(true)
    localStorage.setItem('pwa-install-dismissed', 'true')
  }

  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)

  return (
    <AnimatePresence>
      {showPrompt && !dismissed && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:max-w-sm"
        >
          <Card className="shadow-2xl border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  {isMobile ? (
                    <Smartphone className="h-6 w-6 text-primary" />
                  ) : (
                    <Monitor className="h-6 w-6 text-primary" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-gray-900 mb-1">
                    安装科研智能平台
                  </h4>
                  <p className="text-sm text-gray-600 mb-3">
                    {isMobile 
                      ? '添加到主屏幕，随时随地进行科研工作'
                      : '安装桌面应用，获得更好的使用体验'
                    }
                  </p>
                  
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      onClick={handleInstall}
                      disabled={isInstalling}
                      className="flex-1"
                    >
                      {isInstalling ? (
                        <div className="flex items-center">
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2"></div>
                          安装中...
                        </div>
                      ) : (
                        <>
                          <Download className="h-3 w-3 mr-2" />
                          安装应用
                        </>
                      )}
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleDismiss}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* 安装步骤提示 */}
              {isMobile && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-xs text-gray-500">
                    💡 提示：点击浏览器菜单中的"添加到主屏幕"也可以安装
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default PWAInstallPrompt