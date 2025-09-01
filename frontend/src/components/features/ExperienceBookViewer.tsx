/**
 * 经验书查看器组件
 */

import React from 'react'
import { motion } from 'framer-motion'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  BookOpen, 
  Calendar, 
  TrendingUp, 
  Copy, 
  Download,
  Star,
  BarChart3
} from 'lucide-react'

import { ExperienceBook } from '@/types'
import { useToast } from '@/hooks/use-toast'

interface ExperienceBookViewerProps {
  experienceBook: ExperienceBook
  onClose?: () => void
}

const ExperienceBookViewer: React.FC<ExperienceBookViewerProps> = ({
  experienceBook,
  onClose
}) => {
  const { toast } = useToast()

  // 复制内容
  const copyContent = () => {
    navigator.clipboard.writeText(experienceBook.content)
    toast({
      title: "已复制",
      description: "经验书内容已复制到剪贴板"
    })
  }

  // 导出经验书
  const exportExperienceBook = () => {
    const content = `# ${experienceBook.title}

**研究问题**: ${experienceBook.research_question}
**迭代轮次**: 第 ${experienceBook.iteration_round} 轮
**生成时间**: ${new Date(experienceBook.created_at).toLocaleString('zh-CN')}
**信息增益**: ${(experienceBook.information_gain * 100).toFixed(1)}%

---

${experienceBook.content}
`

    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `经验书_第${experienceBook.iteration_round}轮.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast({
      title: "导出成功",
      description: "经验书已导出为Markdown文件"
    })
  }

  const isDialog = !!onClose

  const content = (
    <div className="space-y-6">
      {/* 经验书元信息 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <BookOpen className="mr-2 h-5 w-5" />
              {experienceBook.title}
            </div>
            
            <div className="flex items-center space-x-2">
              {experienceBook.is_final && (
                <Badge className="bg-green-100 text-green-800">
                  <Star className="mr-1 h-3 w-3" />
                  最终版
                </Badge>
              )}
              
              <Badge variant="outline">
                第 {experienceBook.iteration_round} 轮
              </Badge>
            </div>
          </CardTitle>
          
          <CardDescription>{experienceBook.research_question}</CardDescription>
        </CardHeader>
        
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-gray-400" />
              <span className="text-gray-600">
                {new Date(experienceBook.created_at).toLocaleDateString('zh-CN')}
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-gray-400" />
              <span className="text-gray-600">
                信息增益: {(experienceBook.information_gain * 100).toFixed(1)}%
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4 text-gray-400" />
              <span className="text-gray-600">
                状态: {experienceBook.status === 'completed' ? '已完成' : '生成中'}
              </span>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex space-x-2 mt-4">
            <Button size="sm" onClick={copyContent}>
              <Copy className="mr-2 h-4 w-4" />
              复制内容
            </Button>
            
            <Button size="sm" variant="outline" onClick={exportExperienceBook}>
              <Download className="mr-2 h-4 w-4" />
              导出文件
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 经验书内容 */}
      <Card>
        <CardHeader>
          <CardTitle>经验书内容</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="experience-content">
            <div className="prose prose-gray max-w-none">
              <div className="whitespace-pre-wrap leading-relaxed">
                {experienceBook.content}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 关键洞察 */}
      {experienceBook.key_insights && (
        <Card>
          <CardHeader>
            <CardTitle>关键洞察</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(experienceBook.key_insights).map(([key, value]) => (
                <div key={key} className="border-l-4 border-l-primary pl-4">
                  <h4 className="font-semibold text-gray-900 mb-1">{key}</h4>
                  <p className="text-gray-700 text-sm">{value as string}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )

  if (isDialog) {
    return (
      <Dialog open={true} onOpenChange={() => onClose?.()}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>经验书详情</DialogTitle>
            <DialogDescription>
              查看迭代生成的经验书内容和关键洞察
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {content}
    </motion.div>
  )
}

export default ExperienceBookViewer