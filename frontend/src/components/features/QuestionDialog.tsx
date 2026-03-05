/**
 * 智能问答对话框组件
 */

import React, { useState, useEffect } from 'react'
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
import { Badge } from '@/components/ui/badge'
import { 
  Brain, 
  Send, 
  Lightbulb, 
  BookOpen,
  TrendingUp,
  MessageSquare,
  Copy,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react'

import { analysisAPI } from '@/services/api'
import { useToast } from '@/hooks/use-toast'
import { QuestionResponse } from '@/types'

interface QuestionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: number
}

interface ConversationMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  response_data?: QuestionResponse
}

const QuestionDialog: React.FC<QuestionDialogProps> = ({
  open,
  onOpenChange,
  projectId
}) => {
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const [currentQuestion, setCurrentQuestion] = useState('')
  const [isAsking, setIsAsking] = useState(false)
  const [useMainExperience, setUseMainExperience] = useState(true)
  
  const { toast } = useToast()

  const createGreetingMessage = (): ConversationMessage => ({
    id: 'greeting',
    role: 'assistant',
    content: '你好！我是您的AI研究助手。请问有什么可以帮助您的？',
    timestamp: new Date()
  })

  // 打开对话框时显示欢迎消息，关闭时重置对话
  useEffect(() => {
    if (open) {
      setMessages([createGreetingMessage()])
    } else {
      setMessages([])
    }
  }, [open])

  // 发送问题
  const askQuestion = async () => {
    if (!currentQuestion.trim()) return

    const userMessage: ConversationMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: currentQuestion,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setCurrentQuestion('')
    setIsAsking(true)

    try {
      const response = await analysisAPI.askQuestion({
        project_id: projectId,
        question: currentQuestion,
        use_main_experience: useMainExperience
      })

      const assistantMessage: ConversationMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.answer,
        timestamp: new Date(),
        response_data: response
      }

      setMessages(prev => [...prev, assistantMessage])

    } catch (error: any) {
      toast({
        title: "问答失败",
        description: error.response?.data?.detail || "无法获取回答，请重试",
        variant: "destructive"
      })

      const errorMessage: ConversationMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "抱歉，我无法回答这个问题。请检查项目是否有足够的文献数据，或尝试重新表述问题。",
        timestamp: new Date()
      }

      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsAsking(false)
    }
  }

  // 复制回答
  const copyAnswer = (content: string) => {
    navigator.clipboard.writeText(content)
    toast({
      title: "已复制",
      description: "回答内容已复制到剪贴板"
    })
  }

  // 清空对话
  const clearConversation = () => {
    setMessages([createGreetingMessage()])
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Brain className="mr-2 h-5 w-5" />
            智能问答助手
          </DialogTitle>
          <DialogDescription>
            基于项目文献库和AI经验，为您提供专业的研究问题解答
          </DialogDescription>
        </DialogHeader>

        {/* 配置选项 */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 text-sm">
              <input
                type="checkbox"
                checked={useMainExperience}
                onChange={(e) => setUseMainExperience(e.target.checked)}
                className="rounded"
              />
              <span>优先使用主经验</span>
            </label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={clearConversation}>
              清空对话
            </Button>
          </div>
        </div>

        {/* 对话区域 */}
        <div className="flex-1 overflow-y-auto border rounded-lg p-4 min-h-[400px] max-h-[500px]">
          <AnimatePresence>
            {messages.length === 0 && (
              <div className="text-center py-12">
                <MessageSquare className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">
                  开始您的研究问答
                </h3>
                <p className="text-gray-500 mb-6">
                  您可以询问关于实验方法、参数优化、机理分析等任何研究相关问题
                </p>
                
                {/* 示例问题 */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">示例问题：</p>
                  <div className="space-y-1">
                    {[
                      "如何优化球磨法制备氮化硼纳米片的工艺参数？",
                      "BNS复合材料的表征方法有哪些？",
                      "提高材料导热性能的有效策略是什么？"
                    ].map((example, idx) => (
                      <button
                        key={idx}
                        className="block w-full text-left text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-2 rounded"
                        onClick={() => setCurrentQuestion(example)}
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mb-6 ${message.role === 'user' ? 'text-right' : 'text-left'}`}
              >
                <div className={`inline-block max-w-[85%] ${
                  message.role === 'user' 
                    ? 'bg-primary text-white' 
                    : 'bg-white border border-gray-200'
                } rounded-lg p-4`}>
                  
                  {message.role === 'user' ? (
                    <div>
                      <div className="flex items-center justify-end mb-2">
                        <span className="text-xs opacity-80">
                          {message.timestamp.toLocaleTimeString('zh-CN')}
                        </span>
                      </div>
                      <p>{message.content}</p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <Brain className="h-4 w-4 text-primary" />
                          <span className="text-sm font-medium">AI助手</span>
                        </div>
                        <span className="text-xs text-gray-500">
                          {message.timestamp.toLocaleTimeString('zh-CN')}
                        </span>
                      </div>
                      
                      <div className="prose prose-sm max-w-none">
                        <div className="whitespace-pre-wrap">{message.content}</div>
                      </div>

                      {/* 回答元信息 */}
                      {message.response_data && (
                        <div className="mt-4 pt-4 border-t border-gray-100">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-4 text-xs text-gray-600">
                              <div className="flex items-center space-x-1">
                                <TrendingUp className="h-3 w-3" />
                                <span>置信度: {(message.response_data.confidence * 100).toFixed(1)}%</span>
                              </div>
                              
                              {message.response_data.sources_used.main_experience && (
                                <Badge variant="secondary" className="text-xs">
                                  主经验
                                </Badge>
                              )}
                              
                              {message.response_data.sources_used.literature_segments > 0 && (
                                <Badge variant="secondary" className="text-xs">
                                  {message.response_data.sources_used.literature_segments} 个文献段落
                                </Badge>
                              )}
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => copyAnswer(message.content)}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                              <Button variant="ghost" size="sm">
                                <ThumbsUp className="h-3 w-3" />
                              </Button>
                              <Button variant="ghost" size="sm">
                                <ThumbsDown className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>

                          {/* 后续建议 */}
                          {message.response_data.suggestions?.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-gray-700 mb-2">
                                <Lightbulb className="h-3 w-3 inline mr-1" />
                                相关建议：
                              </p>
                              <div className="space-y-1">
                                {message.response_data.suggestions.map((suggestion, idx) => (
                                  <button
                                    key={idx}
                                    className="block w-full text-left text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-2 rounded"
                                    onClick={() => setCurrentQuestion(suggestion)}
                                  >
                                    {suggestion}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}

            {isAsking && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-left"
              >
                <div className="inline-block bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center space-x-3">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                    <span className="text-sm text-gray-600">AI正在分析您的问题...</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 输入区域 */}
        <div className="border-t pt-4">
          <div className="flex space-x-2">
            <Textarea
              placeholder="请输入您的研究问题..."
              value={currentQuestion}
              onChange={(e) => setCurrentQuestion(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  askQuestion()
                }
              }}
              disabled={isAsking}
              className="min-h-[60px] resize-none"
            />
            <Button 
              onClick={askQuestion}
              disabled={!currentQuestion.trim() || isAsking}
              className="px-6"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          
          <p className="text-xs text-gray-500 mt-2">
            按 Enter 发送，Shift + Enter 换行
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default QuestionDialog