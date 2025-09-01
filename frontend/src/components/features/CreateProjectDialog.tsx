/**
 * 创建项目对话框组件
 */

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  MessageCircle, 
  Upload, 
  Menu, 
  Plus, 
  X,
  Send,
  FileText,
  Brain
} from 'lucide-react'

import { projectAPI } from '@/services/api'
import { useToast } from '@/hooks/use-toast'
import { ProjectCreate, ResearchDirectionRequest } from '@/types'

interface CreateProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type CreationMethod = 'conversation' | 'menu' | 'upload'

const CreateProjectDialog: React.FC<CreateProjectDialogProps> = ({
  open,
  onOpenChange
}) => {
  const [method, setMethod] = useState<CreationMethod | null>(null)
  const [conversationHistory, setConversationHistory] = useState<Array<{role: string, content: string}>>([])
  const [currentMessage, setCurrentMessage] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [suggestedDirection, setSuggestedDirection] = useState<any>(null)
  const [keywords, setKeywords] = useState<string[]>([])
  const [newKeyword, setNewKeyword] = useState('')
  
  const { toast } = useToast()
  const { register, handleSubmit, reset, setValue, watch } = useForm<ProjectCreate>()

  // 重置状态
  const resetDialog = () => {
    setMethod(null)
    setConversationHistory([])
    setCurrentMessage('')
    setSuggestedDirection(null)
    setKeywords([])
    setNewKeyword('')
    reset()
  }

  // 处理对话消息
  const handleSendMessage = async () => {
    if (!currentMessage.trim()) return

    const newHistory = [
      ...conversationHistory,
      { role: 'user', content: currentMessage }
    ]
    setConversationHistory(newHistory)
    setCurrentMessage('')
    setIsAnalyzing(true)

    try {
      const response = await projectAPI.determineDirection({
        user_input: currentMessage,
        conversation_history: newHistory
      })

      setSuggestedDirection(response)
      setKeywords(response.keywords || [])
      
      // 自动填充表单
      setValue('research_direction', response.suggested_direction)
      setValue('keywords', response.keywords)

      setConversationHistory([
        ...newHistory,
        { 
          role: 'assistant', 
          content: `我建议您的研究方向是：${response.suggested_direction}。核心关键词包括：${response.keywords.join('、')}。` 
        }
      ])

    } catch (error) {
      toast({
        title: "分析失败",
        description: "无法分析研究方向，请重试",
        variant: "destructive"
      })
    } finally {
      setIsAnalyzing(false)
    }
  }

  // 添加关键词
  const addKeyword = () => {
    if (newKeyword.trim() && !keywords.includes(newKeyword.trim())) {
      const updatedKeywords = [...keywords, newKeyword.trim()]
      setKeywords(updatedKeywords)
      setValue('keywords', updatedKeywords)
      setNewKeyword('')
    }
  }

  // 移除关键词
  const removeKeyword = (keyword: string) => {
    const updatedKeywords = keywords.filter(k => k !== keyword)
    setKeywords(updatedKeywords)
    setValue('keywords', updatedKeywords)
  }

  // 提交项目
  const onSubmit = async (data: ProjectCreate) => {
    try {
      const projectData = {
        ...data,
        keywords: keywords
      }

      await projectAPI.create(projectData)
      
      toast({
        title: "项目创建成功",
        description: "您的研究项目已创建，可以开始文献采集了"
      })

      onOpenChange(false)
      resetDialog()
      
      // 刷新项目列表
      window.location.reload()

    } catch (error: any) {
      toast({
        title: "创建失败",
        description: error.response?.data?.detail || "项目创建失败，请重试",
        variant: "destructive"
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(open) => {
      onOpenChange(open)
      if (!open) resetDialog()
    }}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">创建新研究项目</DialogTitle>
          <DialogDescription>
            选择一种方式来确定您的研究方向，我们将帮助您构建专业的文献知识库
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 方法选择 */}
          {!method && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              {[
                {
                  id: 'conversation',
                  title: '智能对话',
                  description: '通过与AI对话确定研究方向',
                  icon: MessageCircle,
                  color: 'from-blue-500 to-blue-600'
                },
                {
                  id: 'menu',
                  title: '分类选择',
                  description: '从预设的学科分类中选择',
                  icon: Menu,
                  color: 'from-green-500 to-green-600'
                },
                {
                  id: 'upload',
                  title: '文件上传',
                  description: '上传项目书、申请书等文件',
                  icon: Upload,
                  color: 'from-purple-500 to-purple-600'
                }
              ].map((option) => (
                <Card 
                  key={option.id}
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => setMethod(option.id as CreationMethod)}
                >
                  <CardContent className="p-6 text-center">
                    <div className={`w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r ${option.color} flex items-center justify-center`}>
                      <option.icon className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">{option.title}</h3>
                    <p className="text-gray-600 text-sm">{option.description}</p>
                  </CardContent>
                </Card>
              ))}
            </motion.div>
          )}

          {/* 智能对话界面 */}
          {method === 'conversation' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
              <div className="bg-gray-50 rounded-lg p-4 max-h-60 overflow-y-auto">
                <AnimatePresence>
                  {conversationHistory.length === 0 && (
                    <div className="text-center text-gray-500 py-8">
                      <Brain className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p>请描述您的研究想法或领域，我将帮您确定具体的研究方向</p>
                    </div>
                  )}
                  
                  {conversationHistory.map((msg, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`mb-4 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}
                    >
                      <div className={`inline-block max-w-[80%] p-3 rounded-lg ${
                        msg.role === 'user' 
                          ? 'bg-primary text-white' 
                          : 'bg-white border'
                      }`}>
                        {msg.content}
                      </div>
                    </motion.div>
                  ))}
                  
                  {isAnalyzing && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-left"
                    >
                      <div className="inline-block bg-white border p-3 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                          <span>正在分析您的研究方向...</span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex space-x-2">
                <Input
                  placeholder="请描述您的研究想法..."
                  value={currentMessage}
                  onChange={(e) => setCurrentMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  disabled={isAnalyzing}
                />
                <Button 
                  onClick={handleSendMessage}
                  disabled={!currentMessage.trim() || isAnalyzing}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>

              {/* 建议的研究方向 */}
              {suggestedDirection && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-green-50 border border-green-200 rounded-lg p-4"
                >
                  <h4 className="font-semibold text-green-800 mb-2">建议的研究方向</h4>
                  <p className="text-green-700 mb-3">{suggestedDirection.suggested_direction}</p>
                  
                  {suggestedDirection.follow_up_questions?.length > 0 && (
                    <div>
                      <p className="text-sm text-green-600 mb-2">确认问题：</p>
                      <ul className="text-sm text-green-600 space-y-1">
                        {suggestedDirection.follow_up_questions.map((question: string, idx: number) => (
                          <li key={idx} className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>{question}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}

          {/* 分类选择界面 */}
          {method === 'menu' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
              <div className="text-center py-8">
                <Menu className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-xl font-semibold mb-2">学科分类选择</h3>
                <p className="text-gray-600">从预设的学科分类中选择您的研究领域</p>
              </div>
              
              {/* 这里可以添加学科分类树组件 */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  '材料科学', '化学工程', '生物医学', '物理学', 
                  '计算机科学', '环境科学', '能源工程', '机械工程'
                ].map((field) => (
                  <Button
                    key={field}
                    variant="outline"
                    className="h-auto p-4 text-left"
                    onClick={() => {
                      setValue('research_direction', field)
                      setKeywords([field])
                      setValue('keywords', [field])
                    }}
                  >
                    {field}
                  </Button>
                ))}
              </div>
            </motion.div>
          )}

          {/* 文件上传界面 */}
          {method === 'upload' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary transition-colors">
                <Upload className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-xl font-semibold mb-2">上传项目文件</h3>
                <p className="text-gray-600 mb-4">
                  支持上传项目书、申请书、PPT等文件，AI将自动分析并提取研究方向
                </p>
                <Button>
                  <FileText className="mr-2 h-4 w-4" />
                  选择文件
                </Button>
              </div>
            </motion.div>
          )}

          {/* 项目信息表单 */}
          {method && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">项目名称 *</Label>
                    <Input
                      id="name"
                      placeholder="输入项目名称"
                      {...register('name', { required: true })}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="research_direction">研究方向</Label>
                    <Input
                      id="research_direction"
                      placeholder="研究方向"
                      {...register('research_direction')}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">项目描述</Label>
                  <Textarea
                    id="description"
                    placeholder="详细描述您的研究项目..."
                    rows={3}
                    {...register('description')}
                  />
                </div>

                {/* 关键词管理 */}
                <div>
                  <Label>研究关键词</Label>
                  <div className="flex space-x-2 mb-3">
                    <Input
                      placeholder="添加关键词"
                      value={newKeyword}
                      onChange={(e) => setNewKeyword(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                    />
                    <Button type="button" onClick={addKeyword}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                    {keywords.map((keyword) => (
                      <Badge key={keyword} variant="secondary" className="px-3 py-1">
                        {keyword}
                        <X 
                          className="h-3 w-3 ml-2 cursor-pointer"
                          onClick={() => removeKeyword(keyword)}
                        />
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* 确认建议 */}
                {suggestedDirection && suggestedDirection.confidence < 0.8 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <h4 className="font-semibold text-yellow-800 mb-2">需要进一步确认</h4>
                    <p className="text-yellow-700 text-sm mb-3">
                      AI对您的研究方向还不够确定（置信度：{(suggestedDirection.confidence * 100).toFixed(1)}%）
                    </p>
                    {suggestedDirection.follow_up_questions?.map((question: string, idx: number) => (
                      <p key={idx} className="text-yellow-600 text-sm">• {question}</p>
                    ))}
                  </div>
                )}

                <div className="flex justify-between pt-4">
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => setMethod(null)}
                  >
                    返回选择
                  </Button>
                  
                  <div className="space-x-2">
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                    >
                      取消
                    </Button>
                    <Button type="submit">
                      创建项目
                    </Button>
                  </div>
                </div>
              </form>
            </motion.div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CreateProjectDialog