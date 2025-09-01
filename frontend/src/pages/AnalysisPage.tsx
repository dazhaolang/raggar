/**
 * 智能分析页面
 */

import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Brain,
  Lightbulb,
  TrendingUp,
  BookOpen,
  MessageSquare,
  Zap,
  Target,
  Layers
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'

import { analysisAPI } from '@/services/api'
import { IdeaGenerationResponse, ExperienceBook } from '@/types'

import QuestionDialog from '@/components/features/QuestionDialog'
import ExperienceBookViewer from '@/components/features/ExperienceBookViewer'

const AnalysisPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>()
  const [showQuestionDialog, setShowQuestionDialog] = useState(false)
  const [selectedExperienceBook, setSelectedExperienceBook] = useState<ExperienceBook | null>(null)

  // 获取经验书列表
  const { data: experienceBooksData } = useQuery({
    queryKey: ['experience-books', projectId],
    queryFn: () => analysisAPI.getExperienceBooks(Number(projectId)),
    enabled: !!projectId
  })

  // 获取主经验
  const { data: mainExperience } = useQuery({
    queryKey: ['main-experience', projectId],
    queryFn: () => analysisAPI.getMainExperience(Number(projectId)),
    enabled: !!projectId
  })

  const experienceBooks = experienceBooksData?.experience_books || []
  const finalExperienceBook = experienceBooks.find((book: ExperienceBook) => book.is_final)

  return (
    <div className="space-y-8">
      {/* 页面头部 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-center"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">智能分析</h1>
          <p className="text-gray-600">基于AI的深度文献分析和知识发现</p>
        </div>
        
        <Button onClick={() => setShowQuestionDialog(true)}>
          <MessageSquare className="mr-2 h-4 w-4" />
          智能问答
        </Button>
      </motion.div>

      {/* 分析功能标签页 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">分析概览</TabsTrigger>
            <TabsTrigger value="experience">经验库</TabsTrigger>
            <TabsTrigger value="innovation">创新发现</TabsTrigger>
            <TabsTrigger value="insights">深度洞察</TabsTrigger>
          </TabsList>

          {/* 分析概览 */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* 主经验状态 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Brain className="mr-2 h-5 w-5" />
                    主经验库
                  </CardTitle>
                  <CardDescription>通用知识经验状态</CardDescription>
                </CardHeader>
                <CardContent>
                  {mainExperience?.main_experience ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div>
                          <div className="text-lg font-bold text-green-600">
                            {(mainExperience.quality_scores.completeness * 100).toFixed(0)}%
                          </div>
                          <p className="text-xs text-gray-600">完整性</p>
                        </div>
                        <div>
                          <div className="text-lg font-bold text-blue-600">
                            {(mainExperience.quality_scores.accuracy * 100).toFixed(0)}%
                          </div>
                          <p className="text-xs text-gray-600">准确性</p>
                        </div>
                        <div>
                          <div className="text-lg font-bold text-purple-600">
                            {(mainExperience.quality_scores.usefulness * 100).toFixed(0)}%
                          </div>
                          <p className="text-xs text-gray-600">实用性</p>
                        </div>
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        基于 {mainExperience.source_literature_count} 篇文献生成
                      </div>
                      
                      <Button size="sm" className="w-full">
                        查看主经验
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <Brain className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-sm text-gray-600 mb-3">主经验尚未生成</p>
                      <Button size="sm" className="w-full">
                        生成主经验
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 经验书状态 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <BookOpen className="mr-2 h-5 w-5" />
                    经验书
                  </CardTitle>
                  <CardDescription>迭代生成的专业经验</CardDescription>
                </CardHeader>
                <CardContent>
                  {finalExperienceBook ? (
                    <div className="space-y-3">
                      <div className="text-sm">
                        <div className="font-medium mb-1">最终版本</div>
                        <div className="text-gray-600">
                          第 {finalExperienceBook.iteration_round} 轮迭代
                        </div>
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        信息增益: {(finalExperienceBook.information_gain * 100).toFixed(1)}%
                      </div>
                      
                      <Button 
                        size="sm" 
                        className="w-full"
                        onClick={() => setSelectedExperienceBook(finalExperienceBook)}
                      >
                        查看经验书
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-sm text-gray-600 mb-3">经验书尚未生成</p>
                      <Button size="sm" className="w-full">
                        生成经验书
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 快速分析 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Zap className="mr-2 h-5 w-5" />
                    快速分析
                  </CardTitle>
                  <CardDescription>常用分析功能</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button size="sm" className="w-full justify-start">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    智能问答
                  </Button>
                  
                  <Button size="sm" variant="outline" className="w-full justify-start">
                    <Lightbulb className="mr-2 h-4 w-4" />
                    创新发现
                  </Button>
                  
                  <Button size="sm" variant="outline" className="w-full justify-start">
                    <Target className="mr-2 h-4 w-4" />
                    实验设计
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* 分析历史 */}
            <Card>
              <CardHeader>
                <CardTitle>最近分析</CardTitle>
                <CardDescription>您最近的分析和问答记录</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <MessageSquare className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                  <p>还没有分析记录</p>
                  <p className="text-sm">开始提问来获取AI分析结果</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 经验库标签页 */}
          <TabsContent value="experience" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 经验书列表 */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle>经验书版本</CardTitle>
                    <CardDescription>迭代生成的经验书历史</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {experienceBooks.length > 0 ? (
                      <div className="space-y-3">
                        {experienceBooks.slice(0, 10).map((book: ExperienceBook) => (
                          <div
                            key={book.id}
                            className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                              selectedExperienceBook?.id === book.id 
                                ? 'border-primary bg-primary/5' 
                                : 'hover:border-gray-300'
                            }`}
                            onClick={() => setSelectedExperienceBook(book)}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium text-sm">
                                第 {book.iteration_round} 轮
                              </span>
                              {book.is_final && (
                                <Badge className="text-xs">最终版</Badge>
                              )}
                            </div>
                            
                            <p className="text-xs text-gray-600 mb-2">
                              {book.research_question.substring(0, 50)}...
                            </p>
                            
                            <div className="text-xs text-gray-500">
                              信息增益: {(book.information_gain * 100).toFixed(1)}%
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6">
                        <BookOpen className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">暂无经验书</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* 经验书内容展示 */}
              <div className="lg:col-span-2">
                {selectedExperienceBook ? (
                  <ExperienceBookViewer experienceBook={selectedExperienceBook} />
                ) : (
                  <Card className="h-full">
                    <CardContent className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <Layers className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-600 mb-2">
                          选择经验书版本
                        </h3>
                        <p className="text-gray-500">
                          从左侧列表选择一个经验书版本来查看详细内容
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* 创新发现标签页 */}
          <TabsContent value="innovation" className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold mb-2">创新发现引擎</h2>
              <p className="text-gray-600">基于文献分析发现研究空白和创新机会</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 研究空白发现 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Target className="mr-2 h-5 w-5" />
                    研究空白分析
                  </CardTitle>
                  <CardDescription>
                    识别当前研究领域的空白和不足
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full">
                    <Search className="mr-2 h-4 w-4" />
                    分析研究空白
                  </Button>
                </CardContent>
              </Card>

              {/* 创新想法生成 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Lightbulb className="mr-2 h-5 w-5" />
                    创新想法生成
                  </CardTitle>
                  <CardDescription>
                    基于文献分析生成创新研究想法
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full">
                    <Lightbulb className="mr-2 h-4 w-4" />
                    生成创新想法
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* 创新想法展示区域 */}
            <Card>
              <CardHeader>
                <CardTitle>创新想法库</CardTitle>
                <CardDescription>AI生成的研究创新建议</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <TrendingUp className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">
                    暂无创新想法
                  </h3>
                  <p className="text-gray-500 mb-6">
                    点击上方按钮开始生成基于您项目的创新研究想法
                  </p>
                  <Button>
                    <Lightbulb className="mr-2 h-4 w-4" />
                    立即生成
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 深度洞察标签页 */}
          <TabsContent value="insights" className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold mb-2">深度洞察分析</h2>
              <p className="text-gray-600">多维度的研究领域深度分析</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 趋势分析 */}
              <Card>
                <CardHeader>
                  <CardTitle>研究趋势分析</CardTitle>
                  <CardDescription>
                    基于时间序列分析研究发展趋势
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-48 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-lg">
                    <div className="text-center">
                      <TrendingUp className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">趋势图表</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* 方法论分析 */}
              <Card>
                <CardHeader>
                  <CardTitle>方法论分析</CardTitle>
                  <CardDescription>
                    研究方法和技术路线分析
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-48 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-lg">
                    <div className="text-center">
                      <Layers className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">方法论图表</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* 关键发现 */}
            <Card>
              <CardHeader>
                <CardTitle>关键发现</CardTitle>
                <CardDescription>基于文献分析的重要发现和结论</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Brain className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">
                    深度分析进行中
                  </h3>
                  <p className="text-gray-500 mb-6">
                    AI正在分析您的文献库，生成深度洞察报告
                  </p>
                  <Button>
                    <Brain className="mr-2 h-4 w-4" />
                    开始深度分析
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>

      {/* 对话框 */}
      <QuestionDialog
        open={showQuestionDialog}
        onOpenChange={setShowQuestionDialog}
        projectId={Number(projectId)}
      />

      {/* 经验书查看器 */}
      {selectedExperienceBook && (
        <ExperienceBookViewer 
          experienceBook={selectedExperienceBook}
          onClose={() => setSelectedExperienceBook(null)}
        />
      )}
    </div>
  )
}

export default AnalysisPage