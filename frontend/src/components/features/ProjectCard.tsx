/**
 * 项目卡片组件
 */

import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  BookOpen, 
  Calendar, 
  Tag, 
  TrendingUp,
  MoreVertical,
  Play
} from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Project } from '@/types'

interface ProjectCardProps {
  project: Project
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  // 计算项目完成度（基于文献数量和状态）
  const getCompletionPercentage = () => {
    if (project.literature_count === 0) return 0
    if (project.status === 'completed') return 100
    if (project.literature_count > 500) return 75
    if (project.literature_count > 100) return 50
    return 25
  }

  const getStatusColor = () => {
    switch (project.status) {
      case 'active': return 'bg-green-100 text-green-800'
      case 'completed': return 'bg-blue-100 text-blue-800'
      case 'archived': return 'bg-gray-100 text-gray-800'
      default: return 'bg-yellow-100 text-yellow-800'
    }
  }

  const getStatusText = () => {
    switch (project.status) {
      case 'active': return '进行中'
      case 'completed': return '已完成'
      case 'archived': return '已归档'
      default: return '未知状态'
    }
  }

  const completionPercentage = getCompletionPercentage()

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="h-full hover:shadow-lg transition-shadow duration-300 border-l-4 border-l-primary">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-lg line-clamp-2 mb-2">
                {project.name}
              </CardTitle>
              
              <div className="flex items-center space-x-2 mb-2">
                <Badge className={`text-xs ${getStatusColor()}`}>
                  {getStatusText()}
                </Badge>
                
                <div className="flex items-center text-xs text-gray-500">
                  <Calendar className="h-3 w-3 mr-1" />
                  {new Date(project.created_at).toLocaleDateString('zh-CN')}
                </div>
              </div>
            </div>
            
            <Button variant="ghost" size="sm">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* 项目描述 */}
          {project.description && (
            <p className="text-sm text-gray-600 line-clamp-2">
              {project.description}
            </p>
          )}

          {/* 研究方向 */}
          {project.research_direction && (
            <div className="flex items-start space-x-2">
              <TrendingUp className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <span className="text-sm text-gray-700 line-clamp-1">
                {project.research_direction}
              </span>
            </div>
          )}

          {/* 关键词 */}
          {project.keywords && project.keywords.length > 0 && (
            <div className="flex items-start space-x-2">
              <Tag className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <div className="flex flex-wrap gap-1">
                {project.keywords.slice(0, 3).map((keyword) => (
                  <Badge key={keyword} variant="secondary" className="text-xs">
                    {keyword}
                  </Badge>
                ))}
                {project.keywords.length > 3 && (
                  <Badge variant="secondary" className="text-xs">
                    +{project.keywords.length - 3}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* 文献统计 */}
          <div className="flex items-center space-x-2">
            <BookOpen className="h-4 w-4 text-primary" />
            <span className="text-sm text-gray-700">
              {project.literature_count} 篇文献
            </span>
          </div>

          {/* 进度条 */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-gray-600">
              <span>项目进度</span>
              <span>{completionPercentage}%</span>
            </div>
            <Progress value={completionPercentage} className="h-2" />
          </div>

          {/* 操作按钮 */}
          <div className="flex space-x-2 pt-2">
            <Link to={`/app/project/${project.id}`} className="flex-1">
              <Button className="w-full" size="sm">
                <Play className="h-4 w-4 mr-2" />
                进入项目
              </Button>
            </Link>
            
            <Link to={`/app/project/${project.id}/literature`}>
              <Button variant="outline" size="sm">
                <BookOpen className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default ProjectCard