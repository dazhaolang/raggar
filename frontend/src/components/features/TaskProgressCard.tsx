/**
 * 任务进度卡片组件
 */

import React from 'react'
import { motion } from 'framer-motion'
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  Loader,
  BookOpen,
  Brain,
  Search,
  BarChart3
} from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Task } from '@/types'

interface TaskProgressCardProps {
  task: Task
}

const TaskProgressCard: React.FC<TaskProgressCardProps> = ({ task }) => {
  const getTaskIcon = () => {
    switch (task.task_type) {
      case 'literature_collection':
        return BookOpen
      case 'literature_screening':
        return Search
      case 'structure_extraction':
        return BarChart3
      case 'experience_generation':
        return Brain
      default:
        return Clock
    }
  }

  const getStatusIcon = () => {
    switch (task.status) {
      case 'completed':
        return CheckCircle
      case 'failed':
        return XCircle
      case 'running':
        return Loader
      default:
        return Clock
    }
  }

  const getStatusColor = () => {
    switch (task.status) {
      case 'completed':
        return 'text-green-500'
      case 'failed':
        return 'text-red-500'
      case 'running':
        return 'text-blue-500'
      default:
        return 'text-gray-500'
    }
  }

  const getStatusText = () => {
    switch (task.status) {
      case 'pending':
        return '等待中'
      case 'running':
        return '运行中'
      case 'completed':
        return '已完成'
      case 'failed':
        return '失败'
      case 'cancelled':
        return '已取消'
      default:
        return '未知状态'
    }
  }

  const TaskIcon = getTaskIcon()
  const StatusIcon = getStatusIcon()

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="border-l-4 border-l-primary">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1">
              <div className="p-2 bg-primary/10 rounded-lg">
                <TaskIcon className="h-5 w-5 text-primary" />
              </div>
              
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-gray-900 mb-1">
                  {task.title}
                </h4>
                
                <p className="text-sm text-gray-600 mb-2">
                  {task.current_step}
                </p>
                
                {/* 进度条 */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>进度</span>
                    <span>{task.progress_percentage.toFixed(1)}%</span>
                  </div>
                  <Progress 
                    value={task.progress_percentage} 
                    className="h-2"
                  />
                </div>
                
                {/* 时间信息 */}
                <div className="flex items-center space-x-4 mt-3 text-xs text-gray-500">
                  <div className="flex items-center space-x-1">
                    <Clock className="h-3 w-3" />
                    <span>
                      {new Date(task.created_at).toLocaleString('zh-CN')}
                    </span>
                  </div>
                  
                  {task.estimated_duration && (
                    <div>
                      预计：{Math.round(task.estimated_duration / 60)}分钟
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex flex-col items-end space-y-2">
              <div className="flex items-center space-x-2">
                <StatusIcon className={`h-4 w-4 ${getStatusColor()} ${
                  task.status === 'running' ? 'animate-spin' : ''
                }`} />
                <Badge variant={
                  task.status === 'completed' ? 'default' :
                  task.status === 'failed' ? 'destructive' :
                  'secondary'
                }>
                  {getStatusText()}
                </Badge>
              </div>
              
              {/* 任务结果摘要 */}
              {task.result && task.status === 'completed' && (
                <div className="text-xs text-gray-600 text-right">
                  {task.task_type === 'literature_collection' && task.result.saved_to_db && (
                    <div>保存 {task.result.saved_to_db} 篇文献</div>
                  )}
                  {task.task_type === 'structure_extraction' && task.result.processed_count && (
                    <div>处理 {task.result.processed_count} 篇文献</div>
                  )}
                </div>
              )}
              
              {/* 错误信息 */}
              {task.status === 'failed' && task.error_message && (
                <div className="text-xs text-red-600 max-w-32 text-right">
                  {task.error_message.length > 50 
                    ? task.error_message.substring(0, 50) + '...'
                    : task.error_message
                  }
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default TaskProgressCard