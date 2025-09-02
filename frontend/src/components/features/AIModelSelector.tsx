/**
 * AI模型选择器组件
 */

import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Brain,
  Zap,
  Settings,
  CheckCircle,
  AlertCircle,
  Activity,
  Clock,
  Cpu,
  BarChart3
} from 'lucide-react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

import { aiAPI } from '@/services/api'

interface AIModelSelectorProps {
  onModelChange: (provider: string, model: string) => void
  currentProvider?: string
  currentModel?: string
}

interface AIModel {
  provider: string
  model_name: string
  features: string[]
  max_tokens: number
  is_available: boolean
  is_default: boolean
}

interface ModelPerformance {
  total_requests: number
  successful_requests: number
  avg_response_time: number
  avg_tokens_per_request: number
  error_rate: number
  last_used: string
}

const AIModelSelector: React.FC<AIModelSelectorProps> = ({
  onModelChange,
  currentProvider = 'openai',
  currentModel = 'gpt-4-turbo-preview'
}) => {
  const [selectedProvider, setSelectedProvider] = useState(currentProvider)
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false)

  // 获取可用模型
  const { data: availableModels = [] } = useQuery({
    queryKey: ['available-ai-models'],
    queryFn: () => aiAPI.getAvailableModels(),
    staleTime: 5 * 60 * 1000 // 5分钟缓存
  })

  // 获取模型性能统计
  const { data: performanceStats } = useQuery({
    queryKey: ['ai-model-performance'],
    queryFn: () => aiAPI.getModelPerformanceStats(),
    refetchInterval: 30000 // 30秒刷新
  })

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case 'openai':
        return '🤖'
      case 'anthropic':
        return '🧠'
      case 'google':
        return '🔍'
      case 'local':
        return '💻'
      default:
        return '⚡'
    }
  }

  const getProviderColor = (provider: string) => {
    switch (provider) {
      case 'openai':
        return 'from-green-500 to-green-600'
      case 'anthropic':
        return 'from-purple-500 to-purple-600'
      case 'google':
        return 'from-blue-500 to-blue-600'
      case 'local':
        return 'from-gray-500 to-gray-600'
      default:
        return 'from-gray-400 to-gray-500'
    }
  }

  const getProviderName = (provider: string) => {
    switch (provider) {
      case 'openai':
        return 'OpenAI'
      case 'anthropic':
        return 'Anthropic'
      case 'google':
        return 'Google'
      case 'local':
        return '本地模型'
      default:
        return provider
    }
  }

  const handleProviderChange = (provider: string) => {
    setSelectedProvider(provider)
    
    // 找到该提供商的默认模型
    const providerModels = availableModels.filter((m: AIModel) => m.provider === provider)
    const defaultModel = providerModels.find((m: AIModel) => m.is_default) || providerModels[0]
    
    if (defaultModel) {
      onModelChange(provider, defaultModel.model_name)
    }
  }

  const selectedProviderModels = availableModels.filter((m: AIModel) => m.provider === selectedProvider)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Brain className="mr-2 h-5 w-5" />
          AI模型配置
        </CardTitle>
        <CardDescription>
          选择和配置AI模型，优化分析效果
        </CardDescription>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="selection" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="selection">模型选择</TabsTrigger>
            <TabsTrigger value="performance">性能监控</TabsTrigger>
            <TabsTrigger value="settings">高级设置</TabsTrigger>
          </TabsList>

          {/* 模型选择 */}
          <TabsContent value="selection" className="space-y-4">
            {/* 提供商选择 */}
            <div className="space-y-3">
              <h4 className="font-semibold">AI提供商</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Array.from(new Set(availableModels.map((m: AIModel) => m.provider))).map((provider) => {
                  const providerModels = availableModels.filter((m: AIModel) => m.provider === provider)
                  const isAvailable = providerModels.some((m: AIModel) => m.is_available)
                  
                  return (
                    <Card
                      key={provider}
                      className={`cursor-pointer transition-all ${
                        selectedProvider === provider
                          ? 'border-primary bg-primary/5'
                          : isAvailable 
                            ? 'hover:border-gray-300'
                            : 'opacity-50 cursor-not-allowed'
                      }`}
                      onClick={() => isAvailable && handleProviderChange(provider)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-lg bg-gradient-to-r ${getProviderColor(provider)} flex items-center justify-center text-white text-lg`}>
                            {getProviderIcon(provider)}
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <h5 className="font-semibold">{getProviderName(provider)}</h5>
                              {isAvailable ? (
                                <CheckCircle className="h-4 w-4 text-green-500" />
                              ) : (
                                <AlertCircle className="h-4 w-4 text-red-500" />
                              )}
                            </div>
                            
                            <p className="text-sm text-gray-600">
                              {providerModels.length} 个可用模型
                            </p>
                            
                            <div className="flex flex-wrap gap-1 mt-2">
                              {providerModels[0]?.features.slice(0, 3).map((feature: string) => (
                                <Badge key={feature} variant="outline" className="text-xs">
                                  {feature}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>

            {/* 具体模型选择 */}
            {selectedProviderModels.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold">选择模型</h4>
                <Select
                  value={currentModel}
                  onValueChange={(model) => onModelChange(selectedProvider, model)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择AI模型" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedProviderModels.map((model: AIModel) => (
                      <SelectItem key={model.model_name} value={model.model_name}>
                        <div className="flex items-center space-x-2">
                          <span>{model.model_name}</span>
                          {model.is_default && (
                            <Badge className="text-xs">推荐</Badge>
                          )}
                          {!model.is_available && (
                            <Badge variant="destructive" className="text-xs">不可用</Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {/* 模型信息 */}
                {selectedProviderModels.map((model: AIModel) => {
                  if (model.model_name !== currentModel) return null
                  
                  return (
                    <div key={model.model_name} className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h5 className="font-semibold text-blue-800 mb-2">模型信息</h5>
                      <div className="grid grid-cols-2 gap-4 text-sm text-blue-700">
                        <div>
                          <span className="font-medium">最大Token:</span>
                          <span className="ml-2">{model.max_tokens.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="font-medium">状态:</span>
                          <span className="ml-2">
                            {model.is_available ? '✅ 可用' : '❌ 不可用'}
                          </span>
                        </div>
                      </div>
                      
                      <div className="mt-3">
                        <span className="font-medium text-blue-800">支持功能:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {model.features.map((feature) => (
                            <Badge key={feature} className="text-xs bg-blue-100 text-blue-800">
                              {feature}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* 性能监控 */}
          <TabsContent value="performance" className="space-y-4">
            {performanceStats ? (
              <div className="space-y-4">
                {Object.entries(performanceStats).map(([provider, stats]: [string, any]) => (
                  <Card key={provider}>
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center text-lg">
                        <div className={`w-6 h-6 rounded bg-gradient-to-r ${getProviderColor(provider)} flex items-center justify-center text-white text-sm mr-3`}>
                          {getProviderIcon(provider)}
                        </div>
                        {getProviderName(provider)}
                      </CardTitle>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      {/* 性能指标 */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary">
                            {stats.total_requests}
                          </div>
                          <div className="text-xs text-gray-600">总请求数</div>
                        </div>
                        
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">
                            {((stats.successful_requests / stats.total_requests) * 100).toFixed(1)}%
                          </div>
                          <div className="text-xs text-gray-600">成功率</div>
                        </div>
                        
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">
                            {stats.avg_response_time.toFixed(1)}s
                          </div>
                          <div className="text-xs text-gray-600">平均响应时间</div>
                        </div>
                        
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-600">
                            {stats.avg_tokens_per_request}
                          </div>
                          <div className="text-xs text-gray-600">平均Token数</div>
                        </div>
                      </div>

                      {/* 错误率指示器 */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>错误率</span>
                          <span>{(stats.error_rate * 100).toFixed(1)}%</span>
                        </div>
                        <Progress 
                          value={stats.error_rate * 100} 
                          className={`h-2 ${stats.error_rate > 0.1 ? 'bg-red-100' : 'bg-green-100'}`}
                        />
                      </div>

                      {/* 最后使用时间 */}
                      <div className="text-xs text-gray-500 flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        最后使用: {new Date(stats.last_used).toLocaleString('zh-CN')}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Activity className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">
                  暂无性能数据
                </h3>
                <p className="text-gray-500">
                  使用AI功能后将显示性能统计
                </p>
              </div>
            )}
          </TabsContent>

          {/* 高级设置 */}
          <TabsContent value="settings" className="space-y-4">
            <div className="space-y-4">
              {/* 集成分析设置 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">集成分析</CardTitle>
                  <CardDescription>
                    使用多个AI模型进行分析，提高结果准确性
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-medium">启用多模型集成</h5>
                      <p className="text-sm text-gray-600">
                        同时使用多个AI模型分析，综合结果
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="space-y-3">
                    <h5 className="font-medium">参与集成的模型</h5>
                    <div className="space-y-2">
                      {availableModels
                        .filter((m: AIModel) => m.is_available)
                        .map((model: AIModel) => (
                          <div key={`${model.provider}-${model.model_name}`} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id={`ensemble-${model.provider}`}
                              defaultChecked={['openai', 'anthropic'].includes(model.provider)}
                              className="rounded"
                            />
                            <label htmlFor={`ensemble-${model.provider}`} className="text-sm">
                              {getProviderName(model.provider)} - {model.model_name}
                            </label>
                          </div>
                        ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* 自适应模型选择 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">智能模型选择</CardTitle>
                  <CardDescription>
                    根据任务类型自动选择最适合的AI模型
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-medium">启用自适应选择</h5>
                      <p className="text-sm text-gray-600">
                        系统自动为不同任务选择最适合的模型
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    {[
                      { task: '文献分析', recommended: 'Claude (推理能力强)' },
                      { task: '内容生成', recommended: 'GPT-4 (创造性好)' },
                      { task: '数据提取', recommended: 'GPT-3.5 (效率高)' },
                      { task: '多模态分析', recommended: 'Gemini (多模态)' }
                    ].map((item) => (
                      <div key={item.task} className="p-3 bg-gray-50 rounded-lg">
                        <div className="font-medium text-gray-800">{item.task}</div>
                        <div className="text-gray-600">{item.recommended}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* 成本优化 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">成本优化</CardTitle>
                  <CardDescription>
                    智能管理API调用成本
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium mb-2">成本控制</h5>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" className="rounded" defaultChecked />
                          <span>优先使用低成本模型</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" className="rounded" defaultChecked />
                          <span>启用智能缓存</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" className="rounded" />
                          <span>设置每日使用限额</span>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h5 className="font-medium mb-2">本月使用统计</h5>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>API调用次数:</span>
                          <span className="font-medium">1,234</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Token消耗:</span>
                          <span className="font-medium">45,678</span>
                        </div>
                        <div className="flex justify-between">
                          <span>预估费用:</span>
                          <span className="font-medium text-green-600">$12.34</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

export default AIModelSelector