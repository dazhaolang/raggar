/**
 * 批量操作面板组件
 */

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckSquare,
  Square,
  Trash2,
  Download,
  Tag,
  Star,
  Archive,
  FileText,
  X,
  MoreHorizontal
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'

import { Literature } from '@/types'
import { useToast } from '@/hooks/use-toast'

interface BatchOperationPanelProps {
  selectedItems: Set<number>
  allItems: Literature[]
  onSelectionChange: (selected: Set<number>) => void
  onBatchOperation: (operation: BatchOperation, itemIds: number[]) => Promise<void>
  isVisible: boolean
}

export type BatchOperation = 
  | 'delete'
  | 'export'
  | 'tag'
  | 'favorite'
  | 'archive'
  | 'mark_processed'
  | 'mark_unprocessed'

const BatchOperationPanel: React.FC<BatchOperationPanelProps> = ({
  selectedItems,
  allItems,
  onSelectionChange,
  onBatchOperation,
  isVisible
}) => {
  const [isOperating, setIsOperating] = useState(false)
  const { toast } = useToast()

  const selectedCount = selectedItems.size
  const allSelected = selectedCount === allItems.length && allItems.length > 0
  const someSelected = selectedCount > 0 && selectedCount < allItems.length

  // 全选/取消全选
  const handleSelectAll = () => {
    if (allSelected) {
      onSelectionChange(new Set())
    } else {
      onSelectionChange(new Set(allItems.map(item => item.id)))
    }
  }

  // 执行批量操作
  const executeBatchOperation = async (operation: BatchOperation) => {
    if (selectedItems.size === 0) {
      toast({
        title: "请选择文献",
        description: "请先选择要操作的文献",
        variant: "destructive"
      })
      return
    }

    setIsOperating(true)
    
    try {
      await onBatchOperation(operation, Array.from(selectedItems))
      
      // 操作成功后清除选择
      onSelectionChange(new Set())
      
      toast({
        title: "操作成功",
        description: `已对 ${selectedItems.size} 篇文献执行${getOperationName(operation)}`
      })
    } catch (error) {
      toast({
        title: "操作失败",
        description: "批量操作执行失败，请重试",
        variant: "destructive"
      })
    } finally {
      setIsOperating(false)
    }
  }

  const getOperationName = (operation: BatchOperation): string => {
    switch (operation) {
      case 'delete': return '删除'
      case 'export': return '导出'
      case 'tag': return '标记'
      case 'favorite': return '收藏'
      case 'archive': return '归档'
      case 'mark_processed': return '标记为已处理'
      case 'mark_unprocessed': return '标记为未处理'
      default: return '操作'
    }
  }

  const getOperationIcon = (operation: BatchOperation) => {
    switch (operation) {
      case 'delete': return <Trash2 className="h-4 w-4" />
      case 'export': return <Download className="h-4 w-4" />
      case 'tag': return <Tag className="h-4 w-4" />
      case 'favorite': return <Star className="h-4 w-4" />
      case 'archive': return <Archive className="h-4 w-4" />
      case 'mark_processed': return <CheckSquare className="h-4 w-4" />
      case 'mark_unprocessed': return <Square className="h-4 w-4" />
      default: return <MoreHorizontal className="h-4 w-4" />
    }
  }

  const getOperationColor = (operation: BatchOperation): string => {
    switch (operation) {
      case 'delete': return 'text-red-600 hover:bg-red-50'
      case 'export': return 'text-green-600 hover:bg-green-50'
      case 'favorite': return 'text-yellow-600 hover:bg-yellow-50'
      case 'archive': return 'text-gray-600 hover:bg-gray-50'
      default: return 'text-blue-600 hover:bg-blue-50'
    }
  }

  // 批量操作选项
  const batchOperations: Array<{
    operation: BatchOperation
    label: string
    description: string
    requiresConfirmation?: boolean
  }> = [
    {
      operation: 'export',
      label: '导出文献',
      description: '导出选中文献的详细信息'
    },
    {
      operation: 'tag',
      label: '批量标记',
      description: '为选中文献添加标签'
    },
    {
      operation: 'favorite',
      label: '添加收藏',
      description: '将文献添加到收藏夹'
    },
    {
      operation: 'mark_processed',
      label: '标记已处理',
      description: '标记为已处理状态'
    },
    {
      operation: 'mark_unprocessed',
      label: '标记未处理',
      description: '标记为未处理状态'
    },
    {
      operation: 'archive',
      label: '归档文献',
      description: '将文献移动到归档区域',
      requiresConfirmation: true
    },
    {
      operation: 'delete',
      label: '删除文献',
      description: '永久删除选中的文献',
      requiresConfirmation: true
    }
  ]

  return (
    <AnimatePresence>
      {isVisible && selectedCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed bottom-4 left-4 right-4 z-40 md:left-auto md:right-4 md:max-w-md"
        >
          <Card className="shadow-2xl border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Checkbox
                    checked={allSelected}
                    ref={(ref) => {
                      if (ref) {
                        ref.indeterminate = someSelected
                      }
                    }}
                    onCheckedChange={handleSelectAll}
                  />
                  
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      已选择 {selectedCount} 篇文献
                    </h4>
                    <p className="text-sm text-gray-600">
                      {allSelected ? '已全选' : `共 ${allItems.length} 篇`}
                    </p>
                  </div>
                </div>
                
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onSelectionChange(new Set())}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* 快速操作按钮 */}
              <div className="flex space-x-2 mb-3">
                <Button
                  size="sm"
                  onClick={() => executeBatchOperation('export')}
                  disabled={isOperating}
                >
                  <Download className="h-3 w-3 mr-2" />
                  导出
                </Button>
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => executeBatchOperation('favorite')}
                  disabled={isOperating}
                >
                  <Star className="h-3 w-3 mr-2" />
                  收藏
                </Button>
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => executeBatchOperation('tag')}
                  disabled={isOperating}
                >
                  <Tag className="h-3 w-3 mr-2" />
                  标记
                </Button>

                {/* 更多操作下拉菜单 */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline">
                      <MoreHorizontal className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  
                  <DropdownMenuContent align="end" className="w-48">
                    {batchOperations.map((op) => (
                      <DropdownMenuItem
                        key={op.operation}
                        className={getOperationColor(op.operation)}
                        onClick={() => {
                          if (op.requiresConfirmation) {
                            if (window.confirm(`确定要${op.label}吗？此操作不可撤销。`)) {
                              executeBatchOperation(op.operation)
                            }
                          } else {
                            executeBatchOperation(op.operation)
                          }
                        }}
                        disabled={isOperating}
                      >
                        {getOperationIcon(op.operation)}
                        <div className="ml-2">
                          <div className="font-medium">{op.label}</div>
                          <div className="text-xs opacity-75">{op.description}</div>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* 操作状态 */}
              {isOperating && (
                <div className="flex items-center space-x-2 text-sm text-blue-600">
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                  <span>正在执行批量操作...</span>
                </div>
              )}

              {/* 选中文献预览 */}
              <div className="mt-3 pt-3 border-t border-gray-200">
                <div className="text-xs text-gray-600 mb-2">选中的文献:</div>
                <div className="max-h-20 overflow-y-auto space-y-1">
                  {Array.from(selectedItems).slice(0, 3).map(id => {
                    const item = allItems.find(lit => lit.id === id)
                    return item ? (
                      <div key={id} className="text-xs text-gray-700 truncate">
                        • {item.title}
                      </div>
                    ) : null
                  })}
                  
                  {selectedCount > 3 && (
                    <div className="text-xs text-gray-500">
                      还有 {selectedCount - 3} 篇文献...
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default BatchOperationPanel