/**
 * 项目进度甘特图
 */

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { 
  Calendar, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Loader,
  Target
} from 'lucide-react'
import { format, differenceInDays, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'

interface TaskData {
  id: number
  title: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  progress: number
  startDate: string
  estimatedEndDate?: string
  actualEndDate?: string
  dependencies?: number[]
}

interface ProjectProgressChartProps {
  tasks: TaskData[]
  title?: string
  description?: string
}

const ProjectProgressChart: React.FC<ProjectProgressChartProps> = ({
  tasks,
  title = "项目进度甘特图",
  description = "项目任务执行进度和时间线"
}) => {
  // 计算时间范围
  const timeRange = React.useMemo(() => {
    if (tasks.length === 0) return { start: new Date(), end: new Date(), totalDays: 0 }
    
    const startDates = tasks.map(task => parseISO(task.startDate))
    const endDates = tasks
      .map(task => task.actualEndDate || task.estimatedEndDate)
      .filter(Boolean)
      .map(date => parseISO(date!))
    
    const start = new Date(Math.min(...startDates.map(d => d.getTime())))
    const end = endDates.length > 0 
      ? new Date(Math.max(...endDates.map(d => d.getTime())))
      : new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000) // 默认30天
    
    const totalDays = differenceInDays(end, start) + 1
    
    return { start, end, totalDays }
  }, [tasks])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'running':
        return <Loader className="h-4 w-4 text-blue-500 animate-spin" />
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-500" />
      default:
        return <Clock className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'running':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getProgressBarColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500'
      case 'running':
        return 'bg-blue-500'
      case 'failed':
        return 'bg-red-500'
      default:
        return 'bg-gray-400'
    }
  }

  // 计算任务在时间线上的位置
  const getTaskPosition = (task: TaskData) => {
    const taskStart = parseISO(task.startDate)
    const daysFromStart = differenceInDays(taskStart, timeRange.start)
    const leftPercentage = (daysFromStart / timeRange.totalDays) * 100
    
    const taskEnd = task.actualEndDate || task.estimatedEndDate
    const taskDuration = taskEnd 
      ? differenceInDays(parseISO(taskEnd), taskStart) + 1
      : 7 // 默认7天
    
    const widthPercentage = (taskDuration / timeRange.totalDays) * 100
    
    return {
      left: Math.max(0, leftPercentage),
      width: Math.min(widthPercentage, 100 - leftPercentage)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Target className="mr-2 h-5 w-5 text-primary" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* 时间轴标题 */}
        <div className="mb-4 flex items-center justify-between text-sm text-gray-600">
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4" />
            <span>
              {format(timeRange.start, 'yyyy年MM月dd日', { locale: zhCN })} - 
              {format(timeRange.end, 'yyyy年MM月dd日', { locale: zhCN })}
            </span>
          </div>
          <span>总计 {timeRange.totalDays} 天</span>
        </div>

        {/* 甘特图主体 */}
        <div className="space-y-3">
          {tasks.map((task, index) => {
            const position = getTaskPosition(task)
            
            return (
              <div key={task.id} className="relative">
                {/* 任务信息 */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2 flex-1">
                    {getStatusIcon(task.status)}
                    <span className="font-medium text-sm truncate">
                      {task.title}
                    </span>
                    <Badge className={`text-xs ${getStatusColor(task.status)}`}>
                      {task.status === 'completed' ? '已完成' :
                       task.status === 'running' ? '进行中' :
                       task.status === 'failed' ? '失败' : '待开始'}
                    </Badge>
                  </div>
                  
                  <div className="text-xs text-gray-500">
                    {task.progress.toFixed(0)}%
                  </div>
                </div>

                {/* 进度条背景 */}
                <div className="relative h-8 bg-gray-100 rounded-lg overflow-hidden">
                  {/* 时间线背景 */}
                  <div className="absolute inset-0 flex">
                    {Array.from({ length: Math.ceil(timeRange.totalDays / 7) }).map((_, weekIndex) => (
                      <div
                        key={weekIndex}
                        className="border-r border-gray-200 flex-1"
                        style={{ width: `${100 / Math.ceil(timeRange.totalDays / 7)}%` }}
                      />
                    ))}
                  </div>

                  {/* 任务进度条 */}
                  <div
                    className={`
                      absolute top-1 bottom-1 rounded-md flex items-center px-2
                      ${getProgressBarColor(task.status)} opacity-80
                    `}
                    style={{
                      left: `${position.left}%`,
                      width: `${position.width}%`
                    }}
                  >
                    <div className="flex items-center justify-between w-full text-white text-xs">
                      <span className="truncate">
                        {format(parseISO(task.startDate), 'MM/dd')}
                      </span>
                      {task.progress < 100 && (
                        <span className="ml-1">
                          {task.progress.toFixed(0)}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 进度填充 */}
                  <div
                    className={`
                      absolute top-1 bottom-1 rounded-md
                      ${getProgressBarColor(task.status)}
                    `}
                    style={{
                      left: `${position.left}%`,
                      width: `${position.width * (task.progress / 100)}%`
                    }}
                  />
                </div>

                {/* 任务详情 */}
                <div className="mt-1 text-xs text-gray-500 flex items-center justify-between">
                  <div>
                    开始: {format(parseISO(task.startDate), 'MM月dd日', { locale: zhCN })}
                  </div>
                  {(task.actualEndDate || task.estimatedEndDate) && (
                    <div>
                      {task.actualEndDate ? '完成' : '预计'}: 
                      {format(parseISO(task.actualEndDate || task.estimatedEndDate!), 'MM月dd日', { locale: zhCN })}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* 统计摘要 */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="p-3 bg-green-50 rounded-lg">
            <div className="text-lg font-bold text-green-600">
              {tasks.filter(t => t.status === 'completed').length}
            </div>
            <div className="text-xs text-green-700">已完成</div>
          </div>
          
          <div className="p-3 bg-blue-50 rounded-lg">
            <div className="text-lg font-bold text-blue-600">
              {tasks.filter(t => t.status === 'running').length}
            </div>
            <div className="text-xs text-blue-700">进行中</div>
          </div>
          
          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="text-lg font-bold text-gray-600">
              {tasks.filter(t => t.status === 'pending').length}
            </div>
            <div className="text-xs text-gray-700">待开始</div>
          </div>
          
          <div className="p-3 bg-purple-50 rounded-lg">
            <div className="text-lg font-bold text-purple-600">
              {tasks.length > 0 ? (tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length).toFixed(1) : 0}%
            </div>
            <div className="text-xs text-purple-700">总体进度</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default ProjectProgressChart