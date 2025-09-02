/**
 * 批量选择Hook
 */

import { useState, useCallback, useEffect } from 'react'
import { Literature } from '@/types'

export interface BatchSelectionState {
  selectedItems: Set<number>
  isSelectionMode: boolean
  lastSelectedIndex: number | null
}

export const useBatchSelection = (items: Literature[]) => {
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set())
  const [isSelectionMode, setIsSelectionMode] = useState(false)
  const [lastSelectedIndex, setLastSelectedIndex] = useState<number | null>(null)

  // 重置选择状态
  const resetSelection = useCallback(() => {
    setSelectedItems(new Set())
    setIsSelectionMode(false)
    setLastSelectedIndex(null)
  }, [])

  // 当items变化时重置选择
  useEffect(() => {
    setSelectedItems(prev => {
      const newSelected = new Set<number>()
      const itemIds = new Set(items.map(item => item.id))
      
      // 只保留仍然存在的项目
      prev.forEach(id => {
        if (itemIds.has(id)) {
          newSelected.add(id)
        }
      })
      
      return newSelected
    })
  }, [items])

  // 切换单个项目选择
  const toggleItem = useCallback((itemId: number, index?: number) => {
    setSelectedItems(prev => {
      const newSelected = new Set(prev)
      
      if (newSelected.has(itemId)) {
        newSelected.delete(itemId)
      } else {
        newSelected.add(itemId)
        
        // 进入选择模式
        if (!isSelectionMode) {
          setIsSelectionMode(true)
        }
      }
      
      if (index !== undefined) {
        setLastSelectedIndex(index)
      }
      
      // 如果没有选中项，退出选择模式
      if (newSelected.size === 0) {
        setIsSelectionMode(false)
        setLastSelectedIndex(null)
      }
      
      return newSelected
    })
  }, [isSelectionMode])

  // 范围选择（Shift + Click）
  const selectRange = useCallback((endIndex: number) => {
    if (lastSelectedIndex === null) {
      toggleItem(items[endIndex].id, endIndex)
      return
    }

    const start = Math.min(lastSelectedIndex, endIndex)
    const end = Math.max(lastSelectedIndex, endIndex)
    
    setSelectedItems(prev => {
      const newSelected = new Set(prev)
      
      for (let i = start; i <= end; i++) {
        if (items[i]) {
          newSelected.add(items[i].id)
        }
      }
      
      if (!isSelectionMode) {
        setIsSelectionMode(true)
      }
      
      return newSelected
    })
    
    setLastSelectedIndex(endIndex)
  }, [lastSelectedIndex, items, isSelectionMode, toggleItem])

  // 全选
  const selectAll = useCallback(() => {
    setSelectedItems(new Set(items.map(item => item.id)))
    setIsSelectionMode(true)
  }, [items])

  // 取消全选
  const selectNone = useCallback(() => {
    resetSelection()
  }, [resetSelection])

  // 反选
  const invertSelection = useCallback(() => {
    setSelectedItems(prev => {
      const newSelected = new Set<number>()
      
      items.forEach(item => {
        if (!prev.has(item.id)) {
          newSelected.add(item.id)
        }
      })
      
      if (newSelected.size > 0) {
        setIsSelectionMode(true)
      } else {
        setIsSelectionMode(false)
      }
      
      return newSelected
    })
  }, [items])

  // 按条件选择
  const selectByCondition = useCallback((condition: (item: Literature) => boolean) => {
    setSelectedItems(prev => {
      const newSelected = new Set(prev)
      
      items.forEach(item => {
        if (condition(item)) {
          newSelected.add(item.id)
        }
      })
      
      if (newSelected.size > 0) {
        setIsSelectionMode(true)
      }
      
      return newSelected
    })
  }, [items])

  // 获取选中的项目
  const getSelectedItems = useCallback((): Literature[] => {
    return items.filter(item => selectedItems.has(item.id))
  }, [items, selectedItems])

  // 检查项目是否被选中
  const isItemSelected = useCallback((itemId: number): boolean => {
    return selectedItems.has(itemId)
  }, [selectedItems])

  // 键盘快捷键支持
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 只在选择模式下处理快捷键
      if (!isSelectionMode) return

      // Ctrl/Cmd + A: 全选
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault()
        selectAll()
      }

      // Escape: 取消选择
      if (e.key === 'Escape') {
        resetSelection()
      }

      // Delete: 删除选中项
      if (e.key === 'Delete' && selectedItems.size > 0) {
        if (window.confirm(`确定要删除 ${selectedItems.size} 篇文献吗？`)) {
          // 这里应该调用删除操作
          console.log('Delete selected items:', Array.from(selectedItems))
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSelectionMode, selectedItems, selectAll, resetSelection])

  return {
    selectedItems,
    isSelectionMode,
    selectedCount,
    allSelected: selectedCount === items.length && items.length > 0,
    someSelected: selectedCount > 0 && selectedCount < items.length,
    
    // 操作方法
    toggleItem,
    selectRange,
    selectAll,
    selectNone,
    invertSelection,
    selectByCondition,
    resetSelection,
    
    // 查询方法
    getSelectedItems,
    isItemSelected,
    
    // 状态控制
    setIsSelectionMode
  }
}