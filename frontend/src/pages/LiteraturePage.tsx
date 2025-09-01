/**
 * 文献管理页面
 */

import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Search,
  Filter,
  Download,
  Eye,
  Star,
  Calendar,
  Users,
  ExternalLink
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

import { literatureAPI } from '@/services/api'
import { Literature } from '@/types'

const LiteraturePage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>()
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedLiterature, setSelectedLiterature] = useState<Literature | null>(null)

  // 获取文献列表
  const { data: literature = [], isLoading } = useQuery({
    queryKey: ['project-literature', projectId, currentPage],
    queryFn: () => literatureAPI.getProjectLiterature(Number(projectId), currentPage),
    enabled: !!projectId
  })

  // 过滤文献
  const filteredLiterature = literature.filter((lit: Literature) =>
    searchTerm === '' || 
    lit.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lit.authors.some(author => author.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const getQualityColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100'
    if (score >= 60) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  const getQualityText = (score: number) => {
    if (score >= 80) return '高质量'
    if (score >= 60) return '中等质量'
    return '低质量'
  }

  return (
    <div className="space-y-6">
      {/* 页面头部 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-center"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">文献库</h1>
          <p className="text-gray-600">管理和浏览项目相关文献</p>
        </div>
        
        <div className="flex space-x-2 mt-4 md:mt-0">
          <Button variant="outline">
            <Filter className="mr-2 h-4 w-4" />
            筛选
          </Button>
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            导出
          </Button>
        </div>
      </motion.div>

      {/* 搜索和统计 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col md:flex-row gap-4"
      >
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="搜索文献标题、作者..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        <div className="flex items-center space-x-4 text-sm text-gray-600">
          <span>共 {filteredLiterature.length} 篇文献</span>
          <span>•</span>
          <span>{literature.filter((lit: Literature) => lit.is_processed).length} 篇已处理</span>
        </div>
      </motion.div>

      {/* 文献列表 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-4"
      >
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded mb-2 w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredLiterature.length > 0 ? (
          filteredLiterature.map((lit: Literature, index) => (
            <motion.div
              key={lit.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * index }}
            >
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1 pr-4">
                      {/* 标题和质量评分 */}
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 flex-1">
                          {lit.title}
                        </h3>
                        <Badge className={`ml-2 ${getQualityColor(lit.quality_score)}`}>
                          {getQualityText(lit.quality_score)}
                        </Badge>
                      </div>

                      {/* 作者信息 */}
                      <div className="flex items-center space-x-4 mb-3 text-sm text-gray-600">
                        <div className="flex items-center space-x-1">
                          <Users className="h-4 w-4" />
                          <span>{lit.authors.slice(0, 3).join(', ')}</span>
                          {lit.authors.length > 3 && <span> 等</span>}
                        </div>
                        
                        {lit.publication_year && (
                          <div className="flex items-center space-x-1">
                            <Calendar className="h-4 w-4" />
                            <span>{lit.publication_year}</span>
                          </div>
                        )}
                      </div>

                      {/* 期刊和引用 */}
                      <div className="flex items-center space-x-4 mb-3 text-sm text-gray-600">
                        {lit.journal && (
                          <span className="font-medium">{lit.journal}</span>
                        )}
                        
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4" />
                          <span>{lit.citation_count} 引用</span>
                        </div>
                      </div>

                      {/* 摘要 */}
                      {lit.abstract && (
                        <p className="text-sm text-gray-700 line-clamp-3 mb-4">
                          {lit.abstract}
                        </p>
                      )}

                      {/* 状态标签 */}
                      <div className="flex items-center space-x-2">
                        <Badge variant={lit.is_processed ? "default" : "secondary"}>
                          {lit.is_processed ? "已处理" : "待处理"}
                        </Badge>
                        
                        {lit.relevance_score && (
                          <Badge variant="outline">
                            相关性: {(lit.relevance_score * 10).toFixed(1)}/10
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* 操作按钮 */}
                    <div className="flex flex-col space-y-2">
                      <Button size="sm" variant="outline">
                        <Eye className="h-4 w-4 mr-2" />
                        查看详情
                      </Button>
                      
                      {lit.source_url && (
                        <Button size="sm" variant="ghost" asChild>
                          <a href={lit.source_url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4 mr-2" />
                            原文链接
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">
                {searchTerm ? '未找到匹配的文献' : '还没有文献'}
              </h3>
              <p className="text-gray-500 mb-6">
                {searchTerm 
                  ? '尝试调整搜索关键词或清空搜索条件'
                  : '开始采集文献来构建您的研究知识库'
                }
              </p>
              {!searchTerm && (
                <Button>
                  <BookOpen className="mr-2 h-4 w-4" />
                  采集文献
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* 分页 */}
      {filteredLiterature.length > 20 && (
        <div className="flex justify-center">
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            >
              上一页
            </Button>
            <Button variant="outline">
              第 {currentPage} 页
            </Button>
            <Button 
              variant="outline"
              onClick={() => setCurrentPage(prev => prev + 1)}
            >
              下一页
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default LiteraturePage