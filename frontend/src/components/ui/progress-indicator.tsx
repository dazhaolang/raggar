/**
 * 进度指示器组件
 * 提供多种进度显示样式
 */

import React from 'react'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, XCircle, Clock, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface ProgressIndicatorProps {
  progress: number
  message?: string
  showPercentage?: boolean
  variant?: 'default' | 'compact' | 'detailed'
  status?: 'loading' | 'success' | 'error' | 'idle'
}

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  progress,
  message,
  showPercentage = true,
  variant = 'default',
  status = 'loading'
}) => {
  const getStatusIcon = () => {
    switch (status) {
      case 'loading':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'idle':
        return <Clock className="h-4 w-4 text-gray-400" />
      default:
        return null
    }
  }

  const getStatusColor = () => {
    switch (status) {
      case 'loading':
        return 'bg-blue-500'
      case 'success':
        return 'bg-green-500'
      case 'error':
        return 'bg-red-500'
      case 'idle':
        return 'bg-gray-300'
      default:
        return 'bg-blue-500'
    }
  }

  if (variant === 'compact') {
    return (
      <div className="flex items-center space-x-2">
        {getStatusIcon()}
        <div className="flex-1">
          <Progress value={progress} className="h-2" />
        </div>
        {showPercentage && (
          <span className="text-sm text-gray-600 min-w-[3rem] text-right">
            {Math.round(progress)}%
          </span>
        )}
      </div>
    )
  }

  if (variant === 'detailed') {
    return (
      <Card className="w-full">
        <CardContent className="p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {getStatusIcon()}
                <span className="font-medium">{message || '处理中...'}</span>
              </div>
              <Badge variant={status === 'error' ? 'destructive' : 'default'}>
                {status === 'loading' ? '进行中' : 
                 status === 'success' ? '已完成' : 
                 status === 'error' ? '失败' : '等待中'}
              </Badge>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-gray-600">
                <span>进度</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
            
            {status === 'loading' && (
              <div className="text-xs text-gray-500">
                预计剩余时间: {progress > 0 ? Math.ceil((100 - progress) / 2) : '--'} 秒
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  // Default variant
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {getStatusIcon()}
          <span className="text-sm font-medium">{message || '加载中...'}</span>
        </div>
        {showPercentage && (
          <span className="text-sm text-gray-600">{Math.round(progress)}%</span>
        )}
      </div>
      <Progress value={progress} className="h-2" />
    </div>
  )
}

interface MultiTaskProgressProps {
  tasks: Array<{
    id: string
    name: string
    progress: number
    status: 'loading' | 'success' | 'error' | 'idle'
    message?: string
  }>
  showCompleted?: boolean
}

export const MultiTaskProgress: React.FC<MultiTaskProgressProps> = ({
  tasks,
  showCompleted = false
}) => {
  const activeTasks = tasks.filter(task => 
    task.status === 'loading' || (showCompleted && task.status !== 'idle')
  )

  const totalProgress = tasks.length > 0 
    ? tasks.reduce((sum, task) => sum + task.progress, 0) / tasks.length 
    : 0

  return (
    <div className="space-y-4">
      {/* 总体进度 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-medium">总体进度</span>
          <span className="text-sm text-gray-600">
            {tasks.filter(t => t.status === 'success').length}/{tasks.length} 已完成
          </span>
        </div>
        <Progress value={totalProgress} className="h-3" />
      </div>

      {/* 任务列表 */}
      <AnimatePresence>
        {activeTasks.map((task) => (
          <motion.div
            key={task.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-1"
          >
            <ProgressIndicator
              progress={task.progress}
              message={task.message || task.name}
              variant="compact"
              status={task.status}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

interface CircularProgressProps {
  progress: number
  size?: number
  strokeWidth?: number
  showPercentage?: boolean
  color?: string
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
  progress,
  size = 48,
  strokeWidth = 4,
  showPercentage = true,
  color = '#3b82f6'
}) => {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (progress / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-gray-200"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      {showPercentage && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-semibold">{Math.round(progress)}%</span>
        </div>
      )}
    </div>
  )
}