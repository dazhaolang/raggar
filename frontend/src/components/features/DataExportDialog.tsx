/**
 * 数据导出对话框
 */

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Download,
  FileText,
  FileSpreadsheet,
  FileJson,
  FileImage,
  Database,
  Settings,
  CheckCircle,
  AlertCircle
} from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

import { useToast } from '@/hooks/use-toast'

interface DataExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: number
  selectedLiteratureIds?: number[]
}

interface ExportFormat {
  id: string
  name: string
  description: string
  icon: React.ReactNode
  fileExtension: string
  features: string[]
  recommended?: boolean
}

interface ExportOptions {
  format: string
  includeLiterature: boolean
  includeSegments: boolean
  includeExperienceBooks: boolean
  includeMainExperience: boolean
  includeComments: boolean
  includeActivityLogs: boolean
}

const DataExportDialog: React.FC<DataExportDialogProps> = ({
  open,
  onOpenChange,
  projectId,
  selectedLiteratureIds = []
}) => {
  const [selectedFormat, setSelectedFormat] = useState('json')
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'json',
    includeLiterature: true,
    includeSegments: true,
    includeExperienceBooks: true,
    includeMainExperience: true,
    includeComments: false,
    includeActivityLogs: false
  })
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)

  const { toast } = useToast()

  // 支持的导出格式
  const exportFormats: ExportFormat[] = [
    {
      id: 'json',
      name: 'JSON',
      description: '结构化数据格式，保留完整信息',
      icon: <FileJson className="h-5 w-5" />,
      fileExtension: 'json',
      features: ['完整数据', '结构化', '可读性好'],
      recommended: true
    },
    {
      id: 'csv',
      name: 'CSV',
      description: '表格格式，适合Excel打开',
      icon: <FileSpreadsheet className="h-5 w-5" />,
      fileExtension: 'csv',
      features: ['表格格式', 'Excel兼容', '数据分析']
    },
    {
      id: 'excel',
      name: 'Excel',
      description: 'Microsoft Excel格式，多工作表',
      icon: <FileSpreadsheet className="h-5 w-5" />,
      fileExtension: 'xlsx',
      features: ['多工作表', '格式丰富', '公式支持']
    },
    {
      id: 'markdown',
      name: 'Markdown',
      description: '文档格式，适合阅读和分享',
      icon: <FileText className="h-5 w-5" />,
      fileExtension: 'md',
      features: ['可读性强', '版本控制', '文档格式']
    },
    {
      id: 'bibtex',
      name: 'BibTeX',
      description: 'LaTeX参考文献格式',
      icon: <FileText className="h-5 w-5" />,
      fileExtension: 'bib',
      features: ['LaTeX兼容', '学术标准', '引用管理']
    },
    {
      id: 'ris',
      name: 'RIS',
      description: 'Research Information Systems格式',
      icon: <Database className="h-5 w-5" />,
      fileExtension: 'ris',
      features: ['广泛支持', '文献管理', '标准格式']
    }
  ]

  // 执行导出
  const handleExport = async () => {
    setIsExporting(true)
    setExportProgress(0)

    try {
      // 模拟导出过程
      const steps = [
        { name: '收集数据', progress: 20 },
        { name: '数据转换', progress: 50 },
        { name: '格式化输出', progress: 80 },
        { name: '生成文件', progress: 100 }
      ]

      for (const step of steps) {
        setExportProgress(step.progress)
        await new Promise(resolve => setTimeout(resolve, 500))
      }

      // 模拟文件下载
      const selectedFormatInfo = exportFormats.find(f => f.id === selectedFormat)
      const filename = `project_export_${Date.now()}.${selectedFormatInfo?.fileExtension}`
      
      // 生成模拟导出内容
      let content = ''
      if (selectedFormat === 'json') {
        content = JSON.stringify({
          project_id: projectId,
          export_time: new Date().toISOString(),
          options: exportOptions,
          data: {
            literature_count: selectedLiteratureIds.length || 100,
            segments_count: 250,
            experience_books: 1
          }
        }, null, 2)
      } else if (selectedFormat === 'csv') {
        content = 'ID,Title,Authors,Journal,Year\n1,"Sample Paper","John Doe","Nature",2023'
      } else {
        content = `# 项目导出\n\n导出时间: ${new Date().toLocaleString('zh-CN')}\n格式: ${selectedFormat}`
      }

      // 触发下载
      const blob = new Blob([content], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast({
        title: "导出成功",
        description: `数据已导出为 ${selectedFormat.toUpperCase()} 格式`
      })

      onOpenChange(false)

    } catch (error) {
      toast({
        title: "导出失败",
        description: "数据导出过程中出现错误",
        variant: "destructive"
      })
    } finally {
      setIsExporting(false)
      setExportProgress(0)
    }
  }

  // 更新导出选项
  const updateOption = (key: keyof ExportOptions, value: boolean) => {
    setExportOptions(prev => ({
      ...prev,
      [key]: value
    }))
  }

  // 计算导出大小估算
  const getEstimatedSize = () => {
    let estimatedItems = 0
    
    if (exportOptions.includeLiterature) {
      estimatedItems += selectedLiteratureIds.length || 100
    }
    if (exportOptions.includeSegments) {
      estimatedItems += (selectedLiteratureIds.length || 100) * 3
    }
    if (exportOptions.includeExperienceBooks) {
      estimatedItems += 5
    }
    
    // 估算文件大小（每项约1KB）
    const estimatedSizeKB = estimatedItems * 1
    
    if (estimatedSizeKB < 1024) {
      return `约 ${estimatedSizeKB} KB`
    } else {
      return `约 ${(estimatedSizeKB / 1024).toFixed(1)} MB`
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Download className="mr-2 h-5 w-5" />
            数据导出
          </DialogTitle>
          <DialogDescription>
            选择导出格式和包含的数据内容
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 导出格式选择 */}
          <div>
            <Label className="text-base font-semibold mb-3 block">导出格式</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {exportFormats.map((format) => (
                <Card
                  key={format.id}
                  className={`cursor-pointer transition-all ${
                    selectedFormat === format.id
                      ? 'border-primary bg-primary/5'
                      : 'hover:border-gray-300'
                  }`}
                  onClick={() => {
                    setSelectedFormat(format.id)
                    updateOption('format', format.id as any)
                  }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded ${
                        selectedFormat === format.id ? 'bg-primary text-white' : 'bg-gray-100'
                      }`}>
                        {format.icon}
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-semibold">{format.name}</h4>
                          {format.recommended && (
                            <Badge className="text-xs bg-green-100 text-green-800">
                              推荐
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {format.description}
                        </p>
                        
                        <div className="flex flex-wrap gap-1 mt-2">
                          {format.features.map((feature) => (
                            <Badge key={feature} variant="outline" className="text-xs">
                              {feature}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* 导出内容选择 */}
          <div>
            <Label className="text-base font-semibold mb-3 block">包含内容</Label>
            <div className="space-y-3">
              {[
                {
                  key: 'includeLiterature' as keyof ExportOptions,
                  label: '文献库',
                  description: `包含 ${selectedLiteratureIds.length || '所有'} 篇文献的详细信息`,
                  icon: <FileText className="h-4 w-4" />
                },
                {
                  key: 'includeSegments' as keyof ExportOptions,
                  label: '文献段落',
                  description: '轻结构化处理后的文献段落内容',
                  icon: <Database className="h-4 w-4" />
                },
                {
                  key: 'includeExperienceBooks' as keyof ExportOptions,
                  label: '经验书',
                  description: '迭代生成的经验书内容',
                  icon: <FileText className="h-4 w-4" />
                },
                {
                  key: 'includeMainExperience' as keyof ExportOptions,
                  label: '主经验',
                  description: '通用主经验库内容',
                  icon: <Database className="h-4 w-4" />
                },
                {
                  key: 'includeComments' as keyof ExportOptions,
                  label: '评论讨论',
                  description: '团队协作的评论和讨论内容',
                  icon: <MessageSquare className="h-4 w-4" />
                },
                {
                  key: 'includeActivityLogs' as keyof ExportOptions,
                  label: '活动日志',
                  description: '项目的操作历史记录',
                  icon: <Activity className="h-4 w-4" />
                }
              ].map((option) => (
                <div key={option.key} className="flex items-start space-x-3 p-3 border rounded-lg">
                  <Checkbox
                    checked={exportOptions[option.key]}
                    onCheckedChange={(checked) => updateOption(option.key, checked as boolean)}
                  />
                  
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      {option.icon}
                      <Label className="font-medium">{option.label}</Label>
                    </div>
                    <p className="text-sm text-gray-600">{option.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 导出预览 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-800 mb-2">导出预览</h4>
            <div className="grid grid-cols-2 gap-4 text-sm text-blue-700">
              <div>
                <span className="font-medium">导出格式:</span>
                <span className="ml-2">{exportFormats.find(f => f.id === selectedFormat)?.name}</span>
              </div>
              <div>
                <span className="font-medium">预估大小:</span>
                <span className="ml-2">{getEstimatedSize()}</span>
              </div>
              <div>
                <span className="font-medium">包含内容:</span>
                <span className="ml-2">
                  {Object.values(exportOptions).filter(Boolean).length - 1} 项
                </span>
              </div>
              <div>
                <span className="font-medium">文献数量:</span>
                <span className="ml-2">
                  {selectedLiteratureIds.length || '全部'}
                </span>
              </div>
            </div>
          </div>

          {/* 导出进度 */}
          {isExporting && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm font-medium">正在导出数据...</span>
              </div>
              
              <Progress value={exportProgress} className="h-2" />
              
              <div className="text-xs text-gray-600 text-center">
                {exportProgress < 25 ? '收集数据中...' :
                 exportProgress < 50 ? '数据转换中...' :
                 exportProgress < 80 ? '格式化输出中...' :
                 '生成文件中...'}
              </div>
            </motion.div>
          )}

          {/* 格式特定说明 */}
          {selectedFormat === 'bibtex' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-start space-x-2">
                <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium mb-1">BibTeX格式说明</p>
                  <p>只会导出文献的基本信息（标题、作者、期刊等），不包含经验书等平台特有数据。</p>
                </div>
              </div>
            </div>
          )}

          {selectedFormat === 'ris' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-start space-x-2">
                <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium mb-1">RIS格式说明</p>
                  <p>标准的文献交换格式，可导入到EndNote、Mendeley等文献管理工具。</p>
                </div>
              </div>
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex justify-between pt-4">
            <div className="text-sm text-gray-600">
              {selectedLiteratureIds.length > 0 ? 
                `将导出 ${selectedLiteratureIds.length} 篇选中的文献` :
                '将导出项目的完整数据'
              }
            </div>
            
            <div className="space-x-2">
              <Button 
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isExporting}
              >
                取消
              </Button>
              
              <Button 
                onClick={handleExport}
                disabled={isExporting}
              >
                {isExporting ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    导出中...
                  </div>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    开始导出
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default DataExportDialog