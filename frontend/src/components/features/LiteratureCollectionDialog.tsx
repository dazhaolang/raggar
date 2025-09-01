/**
 * 文献采集对话框组件
 */

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { 
  BookOpen, 
  Search, 
  Plus, 
  X, 
  Globe,
  Database,
  Settings
} from 'lucide-react'

import { literatureAPI } from '@/services/api'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/stores/authStore'

interface LiteratureCollectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: number
}

interface CollectionForm {
  keywords: string[]
  max_count: number
  sources: string[]
}

const LiteratureCollectionDialog: React.FC<LiteratureCollectionDialogProps> = ({
  open,
  onOpenChange,
  projectId
}) => {
  const [keywords, setKeywords] = useState<string[]>([])
  const [newKeyword, setNewKeyword] = useState('')
  const [selectedSources, setSelectedSources] = useState<string[]>(['semantic_scholar', 'google_scholar'])
  const [maxCount, setMaxCount] = useState(1000)
  const [isStarting, setIsStarting] = useState(false)
  
  const { user } = useAuthStore()
  const { toast } = useToast()

  // 可用的文献源
  const availableSources = [
    {
      id: 'semantic_scholar',
      name: 'Semantic Scholar',
      description: '高质量学术文献数据库',
      icon: Database
    },
    {
      id: 'google_scholar',
      name: 'Google Scholar',
      description: '谷歌学术搜索引擎',
      icon: Globe
    }
  ]

  // 根据会员类型设置限制
  const getMembershipLimit = () => {
    switch (user?.membership_type) {
      case 'free':
        return 1000
      case 'premium':
        return 2000
      case 'enterprise':
        return 10000
      default:
        return 1000
    }
  }

  const membershipLimit = getMembershipLimit()

  // 添加关键词
  const addKeyword = () => {
    if (newKeyword.trim() && !keywords.includes(newKeyword.trim())) {
      setKeywords([...keywords, newKeyword.trim()])
      setNewKeyword('')
    }
  }

  // 移除关键词
  const removeKeyword = (keyword: string) => {
    setKeywords(keywords.filter(k => k !== keyword))
  }

  // 切换文献源选择
  const toggleSource = (sourceId: string) => {
    setSelectedSources(prev => 
      prev.includes(sourceId) 
        ? prev.filter(s => s !== sourceId)
        : [...prev, sourceId]
    )
  }

  // 开始采集
  const startCollection = async () => {
    if (keywords.length === 0) {
      toast({
        title: "请添加关键词",
        description: "至少需要一个关键词来采集文献",
        variant: "destructive"
      })
      return
    }

    if (selectedSources.length === 0) {
      toast({
        title: "请选择文献源",
        description: "至少需要选择一个文献来源",
        variant: "destructive"
      })
      return
    }

    setIsStarting(true)

    try {
      const response = await literatureAPI.startCollection({
        project_id: projectId,
        keywords,
        max_count: Math.min(maxCount, membershipLimit),
        sources: selectedSources
      })

      toast({
        title: "采集任务已启动",
        description: `任务ID: ${response.task_id}，预计耗时: ${Math.round(response.estimated_duration / 60)}分钟`
      })

      onOpenChange(false)
      
      // 重置表单
      setKeywords([])
      setNewKeyword('')
      setMaxCount(1000)

    } catch (error: any) {
      toast({
        title: "启动失败",
        description: error.response?.data?.detail || "无法启动文献采集任务",
        variant: "destructive"
      })
    } finally {
      setIsStarting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <BookOpen className="mr-2 h-5 w-5" />
            文献采集配置
          </DialogTitle>
          <DialogDescription>
            配置关键词和采集参数，系统将自动采集相关文献并进行智能筛选
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 关键词配置 */}
          <div className="space-y-3">
            <Label>研究关键词 *</Label>
            
            <div className="flex space-x-2">
              <Input
                placeholder="输入关键词，如：BNS、氮化硼纳米片"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
              />
              <Button type="button" onClick={addKeyword}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            
            {keywords.length > 0 && (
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
            )}
            
            <p className="text-xs text-gray-500">
              建议添加2-5个相关关键词，提高文献采集的准确性
            </p>
          </div>

          {/* 文献源选择 */}
          <div className="space-y-3">
            <Label>文献来源</Label>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {availableSources.map((source) => (
                <div
                  key={source.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedSources.includes(source.id)
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => toggleSource(source.id)}
                >
                  <div className="flex items-start space-x-3">
                    <Checkbox 
                      checked={selectedSources.includes(source.id)}
                      readOnly
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <source.icon className="h-4 w-4 text-primary" />
                        <span className="font-medium">{source.name}</span>
                      </div>
                      <p className="text-sm text-gray-600">{source.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 采集数量配置 */}
          <div className="space-y-3">
            <Label>最大采集数量</Label>
            
            <div className="space-y-2">
              <Input
                type="number"
                value={maxCount}
                onChange={(e) => setMaxCount(Number(e.target.value))}
                min={100}
                max={membershipLimit}
                step={100}
              />
              
              <div className="flex justify-between text-xs text-gray-500">
                <span>当前会员限制：{membershipLimit} 篇</span>
                <span>建议范围：500-2000篇</span>
              </div>
            </div>

            {/* 会员限制提示 */}
            {user?.membership_type === 'free' && maxCount > 1000 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-sm text-yellow-800">
                  免费版用户最多可采集1000篇文献。
                  <Button variant="link" className="p-0 h-auto ml-1 text-yellow-800">
                    升级到专业版
                  </Button>
                  可采集更多文献。
                </p>
              </div>
            )}
          </div>

          {/* 高级选项 */}
          <div className="space-y-3">
            <Label className="flex items-center">
              <Settings className="mr-2 h-4 w-4" />
              高级选项
            </Label>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <Checkbox id="auto-process" defaultChecked />
                <Label htmlFor="auto-process">自动处理文献</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox id="generate-experience" defaultChecked />
                <Label htmlFor="generate-experience">生成主经验</Label>
              </div>
            </div>
          </div>

          {/* 预估信息 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-800 mb-2">采集预估</h4>
            <div className="grid grid-cols-2 gap-4 text-sm text-blue-700">
              <div>
                <span className="font-medium">预计文献数：</span>
                <span>{Math.min(maxCount, membershipLimit)} 篇</span>
              </div>
              <div>
                <span className="font-medium">预计耗时：</span>
                <span>{Math.round(keywords.length * selectedSources.length * 2)} 分钟</span>
              </div>
              <div>
                <span className="font-medium">关键词数：</span>
                <span>{keywords.length} 个</span>
              </div>
              <div>
                <span className="font-medium">文献源：</span>
                <span>{selectedSources.length} 个</span>
              </div>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-between pt-4">
            <Button 
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            
            <Button 
              onClick={startCollection}
              disabled={keywords.length === 0 || selectedSources.length === 0 || isStarting}
            >
              {isStarting ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  启动中...
                </div>
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" />
                  开始采集
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default LiteratureCollectionDialog