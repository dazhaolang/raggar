/**
 * 项目详情页面
 */

import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Brain,
  BarChart3,
  Settings,
  Play,
  Upload,
  MessageSquare,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { projectAPI, literatureAPI, analysisAPI } from '@/services/api'
import { useToast } from '@/hooks/use-toast'

import TaskProgressCard from '@/components/features/TaskProgressCard'
import LiteratureCollectionDialog from '@/components/features/LiteratureCollectionDialog'
import QuestionDialog from '@/components/features/QuestionDialog'
import ProjectProgressChart from '@/components/charts/ProjectProgressChart'
import ResearchHotspotChart from '@/components/charts/ResearchHotspotChart'

const ProjectPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>()
  const [showCollectionDialog, setShowCollectionDialog] = useState(false)
  const [showQuestionDialog, setShowQuestionDialog] = useState(false)
  const { toast } = useToast()

  // 获取项目信息
  const { data: project, isLoading: projectLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectAPI.get(Number(projectId)),
    enabled: !!projectId
  })

  // 获取项目任务
  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ['project-tasks', projectId],
    queryFn: () => projectAPI.getTasks(Number(projectId)),
    enabled: !!projectId,
    refetchInterval: 5000 // 每5秒刷新任务状态
  })

  // 获取文献统计
  const { data: literatureStats } = useQuery({
    queryKey: ['literature-stats', projectId],
    queryFn: () => literatureAPI.getStatistics(Number(projectId)),
    enabled: !!projectId
  })

  // 获取主经验
  const { data: mainExperience } = useQuery({
    queryKey: ['main-experience', projectId],
    queryFn: () => analysisAPI.getMainExperience(Number(projectId)),
    enabled: !!projectId
  })

  const tasks = tasksData?.tasks || []
  const runningTasks = tasks.filter((task: any) => task.status === 'running')
  const completedTasks = tasks.filter((task: any) => task.status === 'completed')

  if (projectLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900">项目不存在</h2>
        <p className="text-gray-600 mt-2">请检查项目ID是否正确</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* 项目头部 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {project.name}
              </h1>
              
              {project.description && (
                <p className="text-gray-600 mb-4">{project.description}</p>
              )}
              
              <div className="flex flex-wrap items-center gap-4">
                {project.research_direction && (
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    <span className="text-sm text-gray-700">{project.research_direction}</span>
                  </div>
                )}
                
                <div className="flex items-center space-x-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <span className="text-sm text-gray-700">
                    {project.literature_count} 篇文献
                  </span>
                </div>
                
                <Badge className={
                  project.status === 'active' ? 'bg-green-100 text-green-800' :
                  project.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                  'bg-gray-100 text-gray-800'
                }>
                  {project.status === 'active' ? '进行中' :
                   project.status === 'completed' ? '已完成' : '未知状态'}
                </Badge>
              </div>

              {/* 关键词 */}
              {project.keywords && project.keywords.length > 0 && (
                <div className="mt-4">
                  <div className="flex flex-wrap gap-2">
                    {project.keywords.map((keyword) => (
                      <Badge key={keyword} variant="secondary">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mt-4 md:mt-0">
              <Button onClick={() => setShowQuestionDialog(true)}>
                <MessageSquare className="mr-2 h-4 w-4" />
                智能问答
              </Button>
              <Button variant="outline">
                <Settings className="mr-2 h-4 w-4" />
                项目设置
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 运行中的任务 */}
      {runningTasks.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Loader className="mr-2 h-5 w-5 animate-spin" />
                正在进行的任务
              </CardTitle>
              <CardDescription>
                系统正在处理以下任务，请耐心等待
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {runningTasks.map((task: any) => (
                  <TaskProgressCard key={task.id} task={task} />
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* 主要内容标签页 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">项目概览</TabsTrigger>
            <TabsTrigger value="literature">文献管理</TabsTrigger>
            <TabsTrigger value="analysis">智能分析</TabsTrigger>
            <TabsTrigger value="experience">经验库</TabsTrigger>
          </TabsList>

          {/* 项目概览 */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* 快速操作 */}
              <Card>
                <CardHeader>
                  <CardTitle>快速操作</CardTitle>
                  <CardDescription>常用功能快捷入口</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    className="w-full justify-start"
                    onClick={() => setShowCollectionDialog(true)}
                  >
                    <BookOpen className="mr-2 h-4 w-4" />
                    采集文献
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => setShowQuestionDialog(true)}
                  >
                    <Brain className="mr-2 h-4 w-4" />
                    智能问答
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                  >
                    <TrendingUp className="mr-2 h-4 w-4" />
                    生成想法
                  </Button>
                </CardContent>
              </Card>

              {/* 文献统计 */}
              {literatureStats && (
                <Card>
                  <CardHeader>
                    <CardTitle>文献统计</CardTitle>
                    <CardDescription>文献库概况</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">总文献数</span>
                      <span className="font-semibold">{literatureStats.total_literature}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">已处理</span>
                      <span className="font-semibold">{literatureStats.processed_literature}</span>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>处理进度</span>
                        <span>{literatureStats.processing_progress.toFixed(1)}%</span>
                      </div>
                      <Progress value={literatureStats.processing_progress} />
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">文献段落</span>
                      <span className="font-semibold">{literatureStats.total_segments}</span>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* 主经验状态 */}
              <Card>
                <CardHeader>
                  <CardTitle>主经验库</CardTitle>
                  <CardDescription>通用经验知识状态</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {mainExperience?.main_experience ? (
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span className="text-sm font-medium">主经验已生成</span>
                      </div>
                      
                      <div className="text-xs text-gray-600 space-y-1">
                        <div>基于 {mainExperience.source_literature_count} 篇文献</div>
                        <div>使用次数：{mainExperience.usage_count}</div>
                        <div>版本：{mainExperience.version}</div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span>完整性</span>
                          <span>{(mainExperience.quality_scores.completeness * 100).toFixed(1)}%</span>
                        </div>
                        <Progress value={mainExperience.quality_scores.completeness * 100} className="h-2" />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <AlertCircle className="h-5 w-5 text-yellow-500" />
                        <span className="text-sm font-medium">主经验未生成</span>
                      </div>
                      
                      <p className="text-xs text-gray-600">
                        需要先采集和处理文献，然后生成主经验库
                      </p>
                      
                      <Button size="sm" className="w-full">
                        生成主经验
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* 项目进度甘特图 */}
            {tasks.length > 0 && (
              <ProjectProgressChart 
                tasks={tasks.map((task: any) => ({
                  id: task.id,
                  title: task.title,
                  status: task.status,
                  progress: task.progress_percentage,
                  startDate: task.created_at,
                  estimatedEndDate: task.estimated_duration 
                    ? new Date(new Date(task.created_at).getTime() + task.estimated_duration * 1000).toISOString()
                    : undefined,
                  actualEndDate: task.completed_at
                }))}
              />
            )}

            {/* 最近任务 */}
            {tasks.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>最近任务</CardTitle>
                  <CardDescription>项目任务执行历史</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {tasks.slice(0, 5).map((task: any) => (
                      <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className={`w-2 h-2 rounded-full ${
                            task.status === 'completed' ? 'bg-green-500' :
                            task.status === 'running' ? 'bg-blue-500' :
                            task.status === 'failed' ? 'bg-red-500' :
                            'bg-gray-400'
                          }`} />
                          
                          <div>
                            <p className="font-medium text-sm">{task.title}</p>
                            <p className="text-xs text-gray-600">{task.current_step}</p>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <p className="text-xs text-gray-500">
                            {new Date(task.created_at).toLocaleString('zh-CN')}
                          </p>
                          <div className="flex items-center space-x-2 mt-1">
                            <Progress value={task.progress_percentage} className="w-16 h-1" />
                            <span className="text-xs font-medium">
                              {task.progress_percentage.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* 文献管理标签页 */}
          <TabsContent value="literature" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">文献管理</h2>
              <Button onClick={() => setShowCollectionDialog(true)}>
                <BookOpen className="mr-2 h-4 w-4" />
                采集文献
              </Button>
            </div>

            {/* 文献统计卡片 */}
            {literatureStats && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold">{literatureStats.total_literature}</div>
                    <p className="text-sm text-gray-600">总文献数</p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold">{literatureStats.processed_literature}</div>
                    <p className="text-sm text-gray-600">已处理</p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold">{literatureStats.total_segments}</div>
                    <p className="text-sm text-gray-600">文献段落</p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold">
                      {literatureStats.processing_progress.toFixed(1)}%
                    </div>
                    <p className="text-sm text-gray-600">处理进度</p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* 年份分布图表 */}
            {literatureStats?.year_distribution && (
              <Card>
                <CardHeader>
                  <CardTitle>文献年份分布</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    {/* 这里可以集成图表库显示年份分布 */}
                    <div className="flex items-center justify-center h-full text-gray-500">
                      年份分布图表（待集成图表库）
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* 智能分析标签页 */}
          <TabsContent value="analysis" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">智能分析</h2>
              <Button onClick={() => setShowQuestionDialog(true)}>
                <Brain className="mr-2 h-4 w-4" />
                提问分析
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 问答功能 */}
              <Card>
                <CardHeader>
                  <CardTitle>智能问答</CardTitle>
                  <CardDescription>
                    基于项目文献库和主经验，回答您的研究问题
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    className="w-full"
                    onClick={() => setShowQuestionDialog(true)}
                  >
                    <MessageSquare className="mr-2 h-4 w-4" />
                    开始提问
                  </Button>
                </CardContent>
              </Card>

              {/* 创新发现 */}
              <Card>
                <CardHeader>
                  <CardTitle>创新发现</CardTitle>
                  <CardDescription>
                    分析研究空白，生成创新想法和研究方向
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="outline">
                    <TrendingUp className="mr-2 h-4 w-4" />
                    生成创新想法
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 经验库标签页 */}
          <TabsContent value="experience" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">经验知识库</h2>
              <Button>
                <Brain className="mr-2 h-4 w-4" />
                生成经验书
              </Button>
            </div>

            {/* 主经验展示 */}
            {mainExperience?.main_experience && (
              <Card>
                <CardHeader>
                  <CardTitle>主经验库</CardTitle>
                  <CardDescription>
                    基于 {mainExperience.source_literature_count} 篇文献生成的通用经验知识
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-2xl font-bold text-green-600">
                          {(mainExperience.quality_scores.completeness * 100).toFixed(0)}%
                        </div>
                        <p className="text-sm text-gray-600">完整性</p>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-blue-600">
                          {(mainExperience.quality_scores.accuracy * 100).toFixed(0)}%
                        </div>
                        <p className="text-sm text-gray-600">准确性</p>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-purple-600">
                          {(mainExperience.quality_scores.usefulness * 100).toFixed(0)}%
                        </div>
                        <p className="text-sm text-gray-600">实用性</p>
                      </div>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-semibold mb-2">覆盖范围</h4>
                      <div className="flex flex-wrap gap-2">
                        {mainExperience.coverage_scope.map((scope: string) => (
                          <Badge key={scope} variant="secondary">
                            {scope}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    
                    <Button className="w-full">
                      查看完整主经验
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </motion.div>

      {/* 对话框 */}
      <LiteratureCollectionDialog
        open={showCollectionDialog}
        onOpenChange={setShowCollectionDialog}
        projectId={Number(projectId)}
      />
      
      <QuestionDialog
        open={showQuestionDialog}
        onOpenChange={setShowQuestionDialog}
        projectId={Number(projectId)}
      />
    </div>
  )
}

export default ProjectPage