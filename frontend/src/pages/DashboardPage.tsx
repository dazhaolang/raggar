/**
 * 用户仪表板页面
 */

import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  Plus, 
  BookOpen, 
  TrendingUp, 
  Clock, 
  Users,
  FileText,
  Brain,
  Search
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useAuthStore } from '@/stores/authStore'
import { projectAPI, userAPI } from '@/services/api'
import { Project, UsageStatistics } from '@/types'

import CreateProjectDialog from '@/components/features/CreateProjectDialog'
import ProjectCard from '@/components/features/ProjectCard'
import UsageChart from '@/components/features/UsageChart'

const DashboardPage: React.FC = () => {
  const { user } = useAuthStore()
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  // 获取项目列表
  const { data: projects = [], isLoading: projectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: projectAPI.list
  })

  // 获取使用统计
  const { data: usageStats, isLoading: statsLoading } = useQuery({
    queryKey: ['usage-statistics'],
    queryFn: userAPI.getUsageStatistics
  })

  const recentProjects = projects.slice(0, 4)

  return (
    <div className="space-y-8">
      {/* 欢迎区域 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-8 text-white"
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              欢迎回来，{user?.full_name || user?.username}！
            </h1>
            <p className="text-blue-100 text-lg">
              准备好开始新的科研探索了吗？让AI助力您的研究之旅。
            </p>
          </div>
          
          <div className="mt-4 md:mt-0">
            <Button 
              onClick={() => setShowCreateDialog(true)}
              size="lg"
              className="bg-white text-blue-600 hover:bg-gray-100"
            >
              <Plus className="mr-2 h-5 w-5" />
              创建新项目
            </Button>
          </div>
        </div>
      </motion.div>

      {/* 统计概览 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            title: "总项目数",
            value: usageStats?.usage.total_projects || 0,
            icon: FileText,
            color: "text-blue-600",
            bgColor: "bg-blue-100"
          },
          {
            title: "处理文献",
            value: usageStats?.usage.total_literature || 0,
            icon: BookOpen,
            color: "text-green-600",
            bgColor: "bg-green-100"
          },
          {
            title: "完成任务",
            value: usageStats?.usage.completed_tasks || 0,
            icon: TrendingUp,
            color: "text-purple-600",
            bgColor: "bg-purple-100"
          },
          {
            title: "会员类型",
            value: user?.membership_type === 'free' ? '免费版' : 
                   user?.membership_type === 'premium' ? '专业版' : '企业版',
            icon: Users,
            color: "text-orange-600",
            bgColor: "bg-orange-100"
          }
        ].map((stat, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 * index }}
          >
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-full ${stat.bgColor}`}>
                    <stat.icon className={`h-6 w-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* 使用限制进度 */}
      {usageStats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>本月使用情况</CardTitle>
              <CardDescription>
                当前会员：{user?.membership_type === 'free' ? '免费版' : 
                         user?.membership_type === 'premium' ? '专业版' : '企业版'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>文献处理</span>
                    <span>
                      {usageStats.usage.monthly_literature_used} / {usageStats.limits.literature === -1 ? '无限制' : usageStats.limits.literature}
                    </span>
                  </div>
                  <Progress value={usageStats.usage_percentage.literature} />
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>项目数量</span>
                    <span>
                      {usageStats.usage.total_projects} / {usageStats.limits.projects === -1 ? '无限制' : usageStats.limits.projects}
                    </span>
                  </div>
                  <Progress value={usageStats.usage_percentage.projects} />
                </div>
              </div>
              
              {user?.membership_type === 'free' && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800 mb-2">
                    升级到专业版，解锁更多功能！
                  </p>
                  <Button size="sm" variant="outline">
                    立即升级
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* 最近项目 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">最近项目</h2>
          <Link to="/app/projects">
            <Button variant="outline">查看全部</Button>
          </Link>
        </div>

        {projectsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-gray-200 rounded mb-4"></div>
                  <div className="h-3 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : recentProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentProjects.map((project: Project, index) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 * index }}
              >
                <ProjectCard project={project} />
              </motion.div>
            ))}
          </div>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <Brain className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">
                还没有项目
              </h3>
              <p className="text-gray-500 mb-6">
                创建您的第一个研究项目，开始AI辅助的科研之旅
              </p>
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="mr-2 h-4 w-4" />
                创建项目
              </Button>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* 快速操作 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6 }}
      >
        <h2 className="text-2xl font-bold mb-6">快速操作</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "智能文献搜索",
              description: "基于关键词快速搜索和筛选相关文献",
              icon: Search,
              action: "开始搜索",
              color: "from-blue-500 to-blue-600"
            },
            {
              title: "研究方向分析",
              description: "AI辅助确定和优化您的研究方向",
              icon: Brain,
              action: "开始分析", 
              color: "from-purple-500 to-purple-600"
            },
            {
              title: "创新想法生成",
              description: "发现研究空白，生成创新研究想法",
              icon: TrendingUp,
              action: "生成想法",
              color: "from-green-500 to-green-600"
            }
          ].map((action, index) => (
            <Card key={index} className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${action.color} flex items-center justify-center mb-4`}>
                  <action.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{action.title}</h3>
                <p className="text-gray-600 mb-4">{action.description}</p>
                <Button variant="outline" className="w-full">
                  {action.action}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </motion.div>

      {/* 创建项目对话框 */}
      <CreateProjectDialog 
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
      />
    </div>
  )
}

export default DashboardPage