/**
 * 批量操作组件
 * 提供文献批量处理功能
 */

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog'
import { 
  MoreVertical, 
  Tag, 
  FolderMove, 
  Download, 
  Trash2,
  Filter,
  CheckSquare,
  Square
} from 'lucide-react'
import { ErrorHandler, confirmationConfigs } from '@/utils/errorHandling'

interface Literature {
  id: number
  title: string
  authors: string[]
  tags: string[]
  category?: string
  project_id: number
}

interface BatchOperationsProps {
  literature: Literature[]
  selectedItems: number[]
  onSelectionChange: (selectedIds: number[]) => void
  onOperationComplete: () => void
  projects?: Array<{id: number, name: string}>
}

const BatchOperations: React.FC<BatchOperationsProps> = ({
  literature,
  selectedItems,
  onSelectionChange,
  onOperationComplete,
  projects = []
}) => {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [showTagDialog, setShowTagDialog] = useState(false)
  const [showMoveDialog, setShowMoveDialog] = useState(false)
  const [showExportDialog, setShowExportDialog] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  
  // 标记相关状态
  const [tagInput, setTagInput] = useState('')
  const [tagAction, setTagAction] = useState<'add' | 'remove' | 'replace'>('add')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  
  // 移动相关状态
  const [targetProjectId, setTargetProjectId] = useState<string>('')
  
  // 导出相关状态
  const [exportFormat, setExportFormat] = useState<string>('json')
  
  // 分类相关状态
  const [newCategory, setNewCategory] = useState('')

  const isAllSelected = selectedItems.length === literature.length
  const isPartialSelected = selectedItems.length > 0 && selectedItems.length < literature.length

  // 全选/取消全选
  const handleSelectAll = () => {
    if (isAllSelected) {
      onSelectionChange([])
    } else {
      onSelectionChange(literature.map(item => item.id))
    }
  }

  // 获取所有已使用的标签
  const getAllTags = () => {
    const allTags = new Set<string>()
    literature.forEach(item => {
      item.tags?.forEach(tag => allTags.add(tag))
    })
    return Array.from(allTags)
  }

  // 批量标记
  const handleBatchTag = async () => {
    if (selectedTags.length === 0) {
      ErrorHandler.showWarning('请选择或输入标签', toast)
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/literature/batch-tag', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          literature_ids: selectedItems,
          tags: selectedTags,
          action: tagAction
        })
      })

      if (!response.ok) throw new Error('批量标记失败')
      
      const result = await response.json()
      
      if (result.success) {
        ErrorHandler.showSuccess(result.message, toast)
        onOperationComplete()
        setShowTagDialog(false)
        setSelectedTags([])
        setTagInput('')
      } else {
        ErrorHandler.showWarning(result.message, toast)
      }
    } catch (error) {
      ErrorHandler.showError(error, toast)
    } finally {
      setLoading(false)
    }
  }

  // 批量移动
  const handleBatchMove = async () => {
    if (!targetProjectId) {
      ErrorHandler.showWarning('请选择目标项目', toast)
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/literature/batch-move', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          literature_ids: selectedItems,
          target_project_id: parseInt(targetProjectId)
        })
      })

      if (!response.ok) throw new Error('批量移动失败')
      
      const result = await response.json()
      
      if (result.success) {
        ErrorHandler.showSuccess(result.message, toast)
        onOperationComplete()
        setShowMoveDialog(false)
        setTargetProjectId('')
      } else {
        ErrorHandler.showWarning(result.message, toast)
      }
    } catch (error) {
      ErrorHandler.showError(error, toast)
    } finally {
      setLoading(false)
    }
  }

  // 批量导出
  const handleBatchExport = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/literature/batch-export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          literature_ids: selectedItems,
          format: exportFormat
        })
      })

      if (!response.ok) throw new Error('批量导出失败')
      
      const result = await response.json()
      
      if (result.success && result.result) {
        // 创建下载链接
        const blob = new Blob([result.result.content], { 
          type: result.result.content_type 
        })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = result.result.filename
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        
        ErrorHandler.showSuccess('导出成功', toast)
        setShowExportDialog(false)
      } else {
        ErrorHandler.showWarning(result.message || '导出失败', toast)
      }
    } catch (error) {
      ErrorHandler.showError(error, toast)
    } finally {
      setLoading(false)
    }
  }

  // 批量删除
  const handleBatchDelete = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/literature/batch-delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(selectedItems)
      })

      if (!response.ok) throw new Error('批量删除失败')
      
      const result = await response.json()
      
      if (result.success) {
        ErrorHandler.showSuccess(result.message, toast)
        onOperationComplete()
        onSelectionChange([])
      } else {
        ErrorHandler.showWarning(result.message, toast)
      }
    } catch (error) {
      ErrorHandler.showError(error, toast)
    } finally {
      setLoading(false)
    }
  }

  // 添加标签到选择列表
  const addTag = () => {
    if (tagInput.trim() && !selectedTags.includes(tagInput.trim())) {
      setSelectedTags([...selectedTags, tagInput.trim()])
      setTagInput('')
    }
  }

  // 从已有标签中添加
  const addExistingTag = (tag: string) => {
    if (!selectedTags.includes(tag)) {
      setSelectedTags([...selectedTags, tag])
    }
  }

  // 移除标签
  const removeTag = (tagToRemove: string) => {
    setSelectedTags(selectedTags.filter(tag => tag !== tagToRemove))
  }

  return (
    <div className="flex items-center space-x-2">
      {/* 全选复选框 */}
      <div className="flex items-center space-x-2">
        <Checkbox
          checked={isAllSelected}
          ref={(el) => {
            if (el) el.indeterminate = isPartialSelected
          }}
          onCheckedChange={handleSelectAll}
        />
        <span className="text-sm text-gray-600">
          {selectedItems.length > 0 ? `已选择 ${selectedItems.length} 项` : '全选'}
        </span>
      </div>

      {/* 批量操作按钮 */}
      {selectedItems.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <MoreVertical className="h-4 w-4" />
              批量操作
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>批量操作</DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            <DropdownMenuItem onClick={() => setShowTagDialog(true)}>
              <Tag className="mr-2 h-4 w-4" />
              标记文献
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={() => setShowMoveDialog(true)}>
              <FolderMove className="mr-2 h-4 w-4" />
              移动到项目
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={() => setShowExportDialog(true)}>
              <Download className="mr-2 h-4 w-4" />
              导出文献
            </DropdownMenuItem>
            
            <DropdownMenuSeparator />
            
            <DropdownMenuItem 
              className="text-red-600"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              删除文献
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* 标记对话框 */}
      <Dialog open={showTagDialog} onOpenChange={setShowTagDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>批量标记文献</DialogTitle>
            <DialogDescription>
              为选中的 {selectedItems.length} 篇文献添加、移除或替换标签
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>操作类型</Label>
              <Select value={tagAction} onValueChange={(value: any) => setTagAction(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="add">添加标签</SelectItem>
                  <SelectItem value="remove">移除标签</SelectItem>
                  <SelectItem value="replace">替换标签</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>添加新标签</Label>
              <div className="flex space-x-2">
                <Input
                  placeholder="输入标签名称"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addTag()}
                />
                <Button onClick={addTag} size="sm">添加</Button>
              </div>
            </div>

            <div>
              <Label>现有标签</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {getAllTags().map(tag => (
                  <Badge
                    key={tag}
                    variant="outline"
                    className="cursor-pointer hover:bg-gray-100"
                    onClick={() => addExistingTag(tag)}
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <Label>已选择的标签</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {selectedTags.map(tag => (
                  <Badge
                    key={tag}
                    variant="default"
                    className="cursor-pointer"
                    onClick={() => removeTag(tag)}
                  >
                    {tag} ×
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTagDialog(false)}>
              取消
            </Button>
            <Button onClick={handleBatchTag} disabled={loading}>
              {loading ? '处理中...' : '确认'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 移动对话框 */}
      <Dialog open={showMoveDialog} onOpenChange={setShowMoveDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>移动文献</DialogTitle>
            <DialogDescription>
              将选中的 {selectedItems.length} 篇文献移动到其他项目
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>目标项目</Label>
              <Select value={targetProjectId} onValueChange={setTargetProjectId}>
                <SelectTrigger>
                  <SelectValue placeholder="选择目标项目" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map(project => (
                    <SelectItem key={project.id} value={project.id.toString()}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMoveDialog(false)}>
              取消
            </Button>
            <Button onClick={handleBatchMove} disabled={loading}>
              {loading ? '移动中...' : '移动'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 导出对话框 */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>导出文献</DialogTitle>
            <DialogDescription>
              导出选中的 {selectedItems.length} 篇文献
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>导出格式</Label>
              <Select value={exportFormat} onValueChange={setExportFormat}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                  <SelectItem value="bibtex">BibTeX</SelectItem>
                  <SelectItem value="ris">RIS</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExportDialog(false)}>
              取消
            </Button>
            <Button onClick={handleBatchExport} disabled={loading}>
              {loading ? '导出中...' : '导出'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <ConfirmationDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        config={{
          ...confirmationConfigs.batchDelete,
          description: `您即将删除 ${selectedItems.length} 篇文献，此操作无法撤销。请确认是否继续？`
        }}
        onConfirm={handleBatchDelete}
        loading={loading}
      />
    </div>
  )
}

export default BatchOperations