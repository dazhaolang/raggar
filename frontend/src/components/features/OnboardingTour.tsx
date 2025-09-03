/**
 * 新手引导组件
 * 提供分步骤的产品导览和功能介绍
 */

import React, { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowRight, 
  ArrowLeft, 
  X, 
  Lightbulb, 
  CheckCircle,
  Play,
  Pause,
  SkipForward
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export interface OnboardingStep {
  id: string
  target: string  // CSS选择器
  title: string
  content: string
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center'
  action?: {
    type: 'click' | 'input' | 'wait'
    description: string
    optional?: boolean
  }
  spotlight?: boolean  // 是否高亮目标元素
  prerequisites?: string[]  // 前置条件
}

interface OnboardingTourProps {
  steps: OnboardingStep[]
  isActive: boolean
  onComplete: () => void
  onSkip: () => void
  onClose: () => void
  autoStart?: boolean
  showProgress?: boolean
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  steps,
  isActive,
  onComplete,
  onSkip,
  onClose,
  autoStart = false,
  showProgress = true
}) => {
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(autoStart)
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set())
  const [targetPosition, setTargetPosition] = useState<{ x: number, y: number } | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const currentStepData = steps[currentStep]

  // 计算目标元素位置
  const calculateTargetPosition = (selector: string) => {
    const element = document.querySelector(selector)
    if (element) {
      const rect = element.getBoundingClientRect()
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      }
    }
    return null
  }

  // 高亮目标元素
  const highlightTarget = (selector: string) => {
    // 移除之前的高亮
    document.querySelectorAll('.onboarding-highlight').forEach(el => {
      el.classList.remove('onboarding-highlight')
    })

    const element = document.querySelector(selector)
    if (element) {
      element.classList.add('onboarding-highlight')
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
      
      const position = calculateTargetPosition(selector)
      setTargetPosition(position)
    }
  }

  // 自动播放控制
  useEffect(() => {
    if (isPlaying && isActive) {
      intervalRef.current = setInterval(() => {
        nextStep()
      }, 5000) // 5秒自动下一步
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isPlaying, isActive, currentStep])

  // 当前步骤变化时更新高亮
  useEffect(() => {
    if (isActive && currentStepData) {
      highlightTarget(currentStepData.target)
    }
  }, [currentStep, isActive])

  // 清理高亮
  useEffect(() => {
    return () => {
      document.querySelectorAll('.onboarding-highlight').forEach(el => {
        el.classList.remove('onboarding-highlight')
      })
    }
  }, [])

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCompletedSteps(prev => new Set([...prev, currentStepData.id]))
      setCurrentStep(prev => prev + 1)
    } else {
      completeOnboarding()
    }
  }

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }

  const skipToStep = (stepIndex: number) => {
    setCurrentStep(stepIndex)
  }

  const completeOnboarding = () => {
    setCompletedSteps(prev => new Set([...prev, currentStepData.id]))
    document.querySelectorAll('.onboarding-highlight').forEach(el => {
      el.classList.remove('onboarding-highlight')
    })
    onComplete()
  }

  const skipOnboarding = () => {
    document.querySelectorAll('.onboarding-highlight').forEach(el => {
      el.classList.remove('onboarding-highlight')
    })
    onSkip()
  }

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying)
  }

  if (!isActive || !currentStepData) {
    return null
  }

  const progress = ((currentStep + 1) / steps.length) * 100

  return (
    <>
      {/* 遮罩层 */}
      <div className="fixed inset-0 bg-black bg-opacity-50 z-40" />
      
      {/* 聚光灯效果 */}
      {currentStepData.spotlight && targetPosition && (
        <div 
          className="fixed z-45 pointer-events-none"
          style={{
            left: targetPosition.x - 100,
            top: targetPosition.y - 100,
            width: 200,
            height: 200,
            background: 'radial-gradient(circle, transparent 60px, rgba(0,0,0,0.8) 120px)',
            borderRadius: '50%'
          }}
        />
      )}

      {/* 引导卡片 */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="fixed z-50 max-w-md"
          style={{
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <Card className="shadow-2xl border-2 border-primary/20">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Lightbulb className="h-5 w-5 text-yellow-500" />
                  <CardTitle className="text-lg">{currentStepData.title}</CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              
              {showProgress && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>步骤 {currentStep + 1} / {steps.length}</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </CardHeader>
            
            <CardContent className="space-y-4">
              <p className="text-gray-700 leading-relaxed">
                {currentStepData.content}
              </p>
              
              {currentStepData.action && (
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="text-xs">
                      {currentStepData.action.type === 'click' ? '点击' :
                       currentStepData.action.type === 'input' ? '输入' : '等待'}
                    </Badge>
                    <span className="text-sm text-blue-800">
                      {currentStepData.action.description}
                    </span>
                  </div>
                  {currentStepData.action.optional && (
                    <p className="text-xs text-blue-600 mt-1">此步骤为可选操作</p>
                  )}
                </div>
              )}
              
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={togglePlayPause}
                    className="h-8"
                  >
                    {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={skipOnboarding}
                    className="h-8 text-gray-500"
                  >
                    <SkipForward className="h-3 w-3 mr-1" />
                    跳过
                  </Button>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={prevStep}
                    disabled={currentStep === 0}
                    className="h-8"
                  >
                    <ArrowLeft className="h-3 w-3 mr-1" />
                    上一步
                  </Button>
                  
                  <Button
                    size="sm"
                    onClick={nextStep}
                    className="h-8"
                  >
                    {currentStep === steps.length - 1 ? (
                      <>
                        <CheckCircle className="h-3 w-3 mr-1" />
                        完成
                      </>
                    ) : (
                      <>
                        下一步
                        <ArrowRight className="h-3 w-3 ml-1" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* 步骤导航点 */}
      {showProgress && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50">
          <div className="flex items-center space-x-2 bg-white rounded-full px-4 py-2 shadow-lg border">
            {steps.map((step, index) => (
              <button
                key={step.id}
                onClick={() => skipToStep(index)}
                className={`w-3 h-3 rounded-full transition-all duration-200 ${
                  index === currentStep 
                    ? 'bg-primary scale-125' 
                    : completedSteps.has(step.id)
                    ? 'bg-green-500'
                    : 'bg-gray-300 hover:bg-gray-400'
                }`}
                title={step.title}
              />
            ))}
          </div>
        </div>
      )}

      {/* CSS样式 */}
      <style jsx global>{`
        .onboarding-highlight {
          position: relative;
          z-index: 41;
          box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.5), 0 0 0 8px rgba(59, 130, 246, 0.2);
          border-radius: 8px;
          transition: all 0.3s ease-in-out;
        }
        
        .onboarding-highlight::after {
          content: '';
          position: absolute;
          inset: -4px;
          border: 2px solid #3b82f6;
          border-radius: 8px;
          animation: pulse 2s infinite;
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </>
  )
}

// 预定义的引导流程
export const dashboardOnboardingSteps: OnboardingStep[] = [
  {
    id: 'welcome',
    target: '.dashboard-welcome',
    title: '欢迎使用科研文献智能分析平台！',
    content: '这里是您的个人仪表板，可以快速查看项目概况、使用统计和最新动态。让我们开始一个简短的导览吧！',
    placement: 'center'
  },
  {
    id: 'create-project',
    target: '.create-project-btn',
    title: '创建您的第一个项目',
    content: '点击这里创建新的研究项目。您可以通过对话、文件上传或选择研究领域来快速开始。',
    placement: 'bottom',
    action: {
      type: 'click',
      description: '点击"创建项目"按钮'
    },
    spotlight: true
  },
  {
    id: 'project-overview',
    target: '.projects-overview',
    title: '项目概览',
    content: '这里显示您的所有项目，包括进度状态、文献数量和最后更新时间。您可以快速切换和管理项目。',
    placement: 'top'
  },
  {
    id: 'literature-search',
    target: '.literature-search',
    title: '智能文献搜索',
    content: '在这里输入关键词开始文献搜索。我们的AI会从多个数据源采集相关文献，并进行智能初筛。',
    placement: 'bottom',
    action: {
      type: 'input',
      description: '尝试输入一个研究关键词'
    },
    spotlight: true
  },
  {
    id: 'analysis-panel',
    target: '.analysis-panel',
    title: '智能分析面板',
    content: '这里是AI分析的核心区域。您可以进行智能问答、查看经验书、生成实验方案等。',
    placement: 'left'
  },
  {
    id: 'user-menu',
    target: '.user-menu',
    title: '个人设置',
    content: '点击头像可以访问个人资料、会员信息、使用统计等设置选项。',
    placement: 'bottom'
  }
]

export const literatureOnboardingSteps: OnboardingStep[] = [
  {
    id: 'literature-list',
    target: '.literature-list',
    title: '文献列表',
    content: '这里显示您项目中的所有文献，包括标题、作者、发表年份等信息。',
    placement: 'top'
  },
  {
    id: 'batch-operations',
    target: '.batch-operations',
    title: '批量操作',
    content: '选择多篇文献后，可以进行批量标记、分类、导出或删除操作，提高工作效率。',
    placement: 'bottom',
    spotlight: true
  },
  {
    id: 'literature-filters',
    target: '.literature-filters',
    title: '筛选和排序',
    content: '使用这些筛选器可以快速找到特定的文献，支持按标签、分类、年份等多种维度筛选。',
    placement: 'right'
  }
]