/**
 * 个性化仪表板组件
 * 提供智能推荐、个性化布局和自适应界面
 */

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Brain,
  TrendingUp,
  Users,
  BookOpen,
  Target,
  Zap,
  Settings,
  RefreshCw,
  MoreVertical,
  Lightbulb,
  Star,
  Clock,
  Activity
} from 'lucide-react'

interface PersonalizedWidget {
  id: string
  type: 'stats' | 'recommendations' | 'trends' | 'tips' | 'activity'
  title: string
  size: 'small' | 'medium' | 'large'
  data: any
  position: { x: number; y: number; w: number; h: number }
  customizable: boolean
}

interface SmartSuggestion {
  id: string
  type: 'action' | 'suggestion' | 'milestone' | 'collaboration'
  title: string
  description: string
  action: string
  priority: number
  icon: string
}

interface PersonalizedDashboardProps {
  userId: number
}

const PersonalizedDashboard: React.FC<PersonalizedDashboardProps> = ({ userId }) => {
  const [widgets, setWidgets] = useState<PersonalizedWidget[]>([])
  const [suggestions, setSuggestions] = useState<SmartSuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [layoutMode, setLayoutMode] = useState<'auto' | 'custom'>('auto')

  useEffect(() => {
    loadPersonalizedContent()
  }, [userId])

  const loadPersonalizedContent = async () => {
    setLoading(true)
    try {
      // 加载个性化组件
      const widgetsResponse = await fetch(`/api/personalization/dashboard-widgets/${userId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      if (widgetsResponse.ok) {
        const widgetsData = await widgetsResponse.json()
        setWidgets(widgetsData)
      }

      // 加载智能建议
      const suggestionsResponse = await fetch(`/api/personalization/smart-suggestions/${userId}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({
          current_page: 'dashboard',
          context: {
            timestamp: new Date().toISOString()
          }
        })
      })
      if (suggestionsResponse.ok) {
        const suggestionsData = await suggestionsResponse.json()
        setSuggestions(suggestionsData)
      }
    } catch (error) {
      console.error('加载个性化内容失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const refreshDashboard = async () => {
    setRefreshing(true)
    await loadPersonalizedContent()
    setRefreshing(false)
  }

  const executeAction = async (action: string, params?: any) => {
    try {
      switch (action) {
        case 'open_batch_operations':
          // 导航到批量操作页面
          window.location.href = '/app/literature?tab=batch'
          break
        case 'open_search_settings':
          // 打开搜索设置
          window.location.href = '/app/settings?section=search'
          break
        case 'open_collaboration_panel':
          // 打开协作面板
          window.location.href = '/app/collaboration'
          break
        case 'open_report_generator':
          // 打开报告生成器
          window.location.href = '/app/reports/generator'
          break
        default:
          console.log('执行动作:', action, params)
      }
    } catch (error) {
      console.error('执行动作失败:', error)
    }
  }

  const renderWidget = (widget: PersonalizedWidget) => {
    const { type, title, data, size } = widget

    const widgetClasses = {
      small: 'col-span-1 row-span-1',
      medium: 'col-span-2 row-span-1', 
      large: 'col-span-2 row-span-2'
    }

    return (
      <motion.div
        key={widget.id}
        layout
        className={`${widgetClasses[size]}`}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
      >
        <Card className="h-full">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            {widget.customizable && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>自定义</DropdownMenuItem>
                  <DropdownMenuItem>移动</DropdownMenuItem>
                  <DropdownMenuItem>隐藏</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </CardHeader>
          <CardContent>
            {type === 'stats' && <StatsWidget data={data} />}
            {type === 'recommendations' && <RecommendationsWidget data={data} />}
            {type === 'trends' && <TrendsWidget data={data} />}
            {type === 'tips' && <TipsWidget data={data} />}
            {type === 'activity' && <ActivityWidget data={data} />}
          </CardContent>
        </Card>
      </motion.div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-4 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-8 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 智能建议栏 */}
      {suggestions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg p-4 text-white"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Lightbulb className="h-6 w-6" />
              <div>
                <h3 className="font-semibold">智能建议</h3>
                <p className="text-sm opacity-90">{suggestions[0].description}</p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => executeAction(suggestions[0].action)}
            >
              {suggestions[0].type === 'action' ? '立即执行' : '查看详情'}
            </Button>
          </div>
          
          {suggestions.length > 1 && (
            <div className="mt-3 flex space-x-2">
              {suggestions.slice(1, 4).map((suggestion, index) => (
                <Badge
                  key={suggestion.id}
                  variant="secondary"
                  className="cursor-pointer hover:bg-white/20"
                  onClick={() => executeAction(suggestion.action)}
                >
                  {suggestion.title}
                </Badge>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* 仪表板控制栏 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold">个性化仪表板</h1>
          <Badge variant="outline" className="text-xs">
            {layoutMode === 'auto' ? '智能布局' : '自定义布局'}
          </Badge>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshDashboard}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-1 ${refreshing ? 'animate-spin' : ''}`} />
            刷新
          </Button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-1" />
                设置
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>布局设置</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setLayoutMode('auto')}>
                智能布局
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLayoutMode('custom')}>
                自定义布局
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>添加组件</DropdownMenuItem>
              <DropdownMenuItem>重置布局</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* 个性化组件网格 */}
      <div className="grid grid-cols-4 gap-6 auto-rows-fr">
        <AnimatePresence>
          {widgets.map(renderWidget)}
        </AnimatePresence>
      </div>

      {/* 快速操作面板 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Zap className="h-5 w-5" />
            <span>快速操作</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button
              variant="outline"
              className="h-20 flex-col space-y-2"
              onClick={() => executeAction('create_project')}
            >
              <Target className="h-6 w-6" />
              <span>创建项目</span>
            </Button>
            
            <Button
              variant="outline"
              className="h-20 flex-col space-y-2"
              onClick={() => executeAction('search_literature')}
            >
              <BookOpen className="h-6 w-6" />
              <span>搜索文献</span>
            </Button>
            
            <Button
              variant="outline"
              className="h-20 flex-col space-y-2"
              onClick={() => executeAction('ai_analysis')}
            >
              <Brain className="h-6 w-6" />
              <span>AI分析</span>
            </Button>
            
            <Button
              variant="outline"
              className="h-20 flex-col space-y-2"
              onClick={() => executeAction('find_collaborators')}
            >
              <Users className="h-6 w-6" />
              <span>寻找协作</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// 子组件实现
const StatsWidget: React.FC<{ data: any }> = ({ data }) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-primary">{data.total_projects}</div>
          <div className="text-xs text-gray-600">项目总数</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">{data.total_literature}</div>
          <div className="text-xs text-gray-600">文献总数</div>
        </div>
      </div>
      
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span>本月活跃度</span>
          <span>{data.this_month_activity}</span>
        </div>
        <Progress value={data.efficiency_score} className="h-2" />
        <div className="text-xs text-gray-600 text-center">
          效率分数: {Math.round(data.efficiency_score)}%
        </div>
      </div>
    </div>
  )
}

const RecommendationsWidget: React.FC<{ data: any }> = ({ data }) => {
  return (
    <div className="space-y-3">
      {data.slice(0, 3).map((rec: any, index: number) => (
        <motion.div
          key={rec.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.1 }}
          className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className="font-medium text-sm line-clamp-2">{rec.title}</h4>
              <p className="text-xs text-gray-600 mt-1 line-clamp-2">{rec.description}</p>
            </div>
            <div className="flex items-center space-x-1 ml-2">
              <Star className="h-3 w-3 text-yellow-500" />
              <span className="text-xs">{rec.score.toFixed(1)}</span>
            </div>
          </div>
        </motion.div>
      ))}
      
      <Button variant="ghost" size="sm" className="w-full">
        查看更多推荐
      </Button>
    </div>
  )
}

const TrendsWidget: React.FC<{ data: any }> = ({ data }) => {
  return (
    <div className="space-y-3">
      {data.slice(0, 4).map((trend: any, index: number) => (
        <div key={index} className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <TrendingUp className="h-4 w-4 text-green-500" />
            <span className="text-sm font-medium">{trend.topic}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Badge variant="outline" className="text-xs">
              +{trend.growth_rate}%
            </Badge>
          </div>
        </div>
      ))}
    </div>
  )
}

const TipsWidget: React.FC<{ data: any }> = ({ data }) => {
  const [currentTip, setCurrentTip] = useState(0)

  useEffect(() => {
    if (data.length > 1) {
      const interval = setInterval(() => {
        setCurrentTip((prev) => (prev + 1) % data.length)
      }, 5000)
      return () => clearInterval(interval)
    }
  }, [data.length])

  if (!data || data.length === 0) {
    return <div className="text-center text-gray-500">暂无智能提示</div>
  }

  return (
    <div className="space-y-3">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentTip}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="p-3 bg-blue-50 rounded-lg border border-blue-200"
        >
          <div className="flex items-start space-x-2">
            <Lightbulb className="h-4 w-4 text-blue-600 mt-0.5" />
            <div>
              <h4 className="text-sm font-medium text-blue-900">{data[currentTip].title}</h4>
              <p className="text-xs text-blue-700 mt-1">{data[currentTip].content}</p>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
      
      {data.length > 1 && (
        <div className="flex justify-center space-x-1">
          {data.map((_: any, index: number) => (
            <button
              key={index}
              onClick={() => setCurrentTip(index)}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentTip ? 'bg-blue-500' : 'bg-gray-300'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  )
}

const ActivityWidget: React.FC<{ data: any }> = ({ data }) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">最近活动</h4>
        <Activity className="h-4 w-4 text-gray-600" />
      </div>
      
      <div className="space-y-2">
        {data.recent_activities?.slice(0, 4).map((activity: any, index: number) => (
          <div key={index} className="flex items-center space-x-3">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <div className="flex-1">
              <p className="text-sm">{activity.description}</p>
              <p className="text-xs text-gray-500">{activity.time}</p>
            </div>
          </div>
        ))}
      </div>
      
      <Button variant="ghost" size="sm" className="w-full">
        查看全部活动
      </Button>
    </div>
  )
}

export default PersonalizedDashboard