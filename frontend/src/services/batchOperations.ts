/**
 * 批量操作服务
 */

import { Literature } from '@/types'
import { BatchOperation } from '@/components/features/BatchOperationPanel'

export interface BatchOperationResult {
  success: boolean
  message: string
  processedCount: number
  errors?: string[]
}

export class BatchOperationService {
  
  // 批量导出文献
  static async exportLiterature(literatureIds: number[], format: 'json' | 'csv' | 'bibtex' = 'json'): Promise<BatchOperationResult> {
    try {
      // 这里应该调用后端API
      // const response = await literatureAPI.batchExport(literatureIds, format)
      
      // 模拟导出功能
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-')
      const filename = `literature_export_${timestamp}.${format}`
      
      // 创建导出内容
      let content = ''
      let mimeType = 'application/json'
      
      switch (format) {
        case 'json':
          content = JSON.stringify({
            exported_at: new Date().toISOString(),
            literature_ids: literatureIds,
            count: literatureIds.length
          }, null, 2)
          mimeType = 'application/json'
          break
          
        case 'csv':
          content = 'ID,Title,Authors,Journal,Year,Citations,Quality Score\n'
          content += literatureIds.map(id => 
            `${id},"Literature ${id}","Author ${id}","Journal ${id}",2023,50,75`
          ).join('\n')
          mimeType = 'text/csv'
          break
          
        case 'bibtex':
          content = literatureIds.map(id => 
            `@article{lit${id},\n  title={Literature ${id}},\n  author={Author ${id}},\n  year={2023}\n}`
          ).join('\n\n')
          mimeType = 'text/plain'
          break
      }
      
      // 触发下载
      const blob = new Blob([content], { type: mimeType })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      return {
        success: true,
        message: `已导出 ${literatureIds.length} 篇文献`,
        processedCount: literatureIds.length
      }
    } catch (error) {
      return {
        success: false,
        message: '导出失败',
        processedCount: 0,
        errors: [error instanceof Error ? error.message : '未知错误']
      }
    }
  }

  // 批量添加标签
  static async addTags(literatureIds: number[], tags: string[]): Promise<BatchOperationResult> {
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // 保存到localStorage（模拟）
      const existingTags = JSON.parse(localStorage.getItem('literature-tags') || '{}')
      
      literatureIds.forEach(id => {
        if (!existingTags[id]) {
          existingTags[id] = []
        }
        existingTags[id] = [...new Set([...existingTags[id], ...tags])]
      })
      
      localStorage.setItem('literature-tags', JSON.stringify(existingTags))
      
      return {
        success: true,
        message: `已为 ${literatureIds.length} 篇文献添加标签`,
        processedCount: literatureIds.length
      }
    } catch (error) {
      return {
        success: false,
        message: '添加标签失败',
        processedCount: 0,
        errors: [error instanceof Error ? error.message : '未知错误']
      }
    }
  }

  // 批量收藏
  static async addToFavorites(literatureIds: number[]): Promise<BatchOperationResult> {
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const favorites = JSON.parse(localStorage.getItem('literature-favorites') || '[]')
      const newFavorites = [...new Set([...favorites, ...literatureIds])]
      
      localStorage.setItem('literature-favorites', JSON.stringify(newFavorites))
      
      return {
        success: true,
        message: `已收藏 ${literatureIds.length} 篇文献`,
        processedCount: literatureIds.length
      }
    } catch (error) {
      return {
        success: false,
        message: '收藏失败',
        processedCount: 0,
        errors: [error instanceof Error ? error.message : '未知错误']
      }
    }
  }

  // 批量更改处理状态
  static async updateProcessingStatus(literatureIds: number[], processed: boolean): Promise<BatchOperationResult> {
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      return {
        success: true,
        message: `已将 ${literatureIds.length} 篇文献标记为${processed ? '已处理' : '未处理'}`,
        processedCount: literatureIds.length
      }
    } catch (error) {
      return {
        success: false,
        message: '状态更新失败',
        processedCount: 0,
        errors: [error instanceof Error ? error.message : '未知错误']
      }
    }
  }

  // 批量归档
  static async archiveLiterature(literatureIds: number[]): Promise<BatchOperationResult> {
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const archived = JSON.parse(localStorage.getItem('literature-archived') || '[]')
      const newArchived = [...new Set([...archived, ...literatureIds])]
      
      localStorage.setItem('literature-archived', JSON.stringify(newArchived))
      
      return {
        success: true,
        message: `已归档 ${literatureIds.length} 篇文献`,
        processedCount: literatureIds.length
      }
    } catch (error) {
      return {
        success: false,
        message: '归档失败',
        processedCount: 0,
        errors: [error instanceof Error ? error.message : '未知错误']
      }
    }
  }

  // 批量删除
  static async deleteLiterature(literatureIds: number[]): Promise<BatchOperationResult> {
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      return {
        success: true,
        message: `已删除 ${literatureIds.length} 篇文献`,
        processedCount: literatureIds.length
      }
    } catch (error) {
      return {
        success: false,
        message: '删除失败',
        processedCount: 0,
        errors: [error instanceof Error ? error.message : '未知错误']
      }
    }
  }

  // 执行批量操作的统一入口
  static async executeBatchOperation(
    operation: BatchOperation,
    literatureIds: number[],
    options?: any
  ): Promise<BatchOperationResult> {
    if (literatureIds.length === 0) {
      return {
        success: false,
        message: '没有选择文献',
        processedCount: 0
      }
    }

    switch (operation) {
      case 'export':
        return this.exportLiterature(literatureIds, options?.format || 'json')
        
      case 'tag':
        return this.addTags(literatureIds, options?.tags || [])
        
      case 'favorite':
        return this.addToFavorites(literatureIds)
        
      case 'mark_processed':
        return this.updateProcessingStatus(literatureIds, true)
        
      case 'mark_unprocessed':
        return this.updateProcessingStatus(literatureIds, false)
        
      case 'archive':
        return this.archiveLiterature(literatureIds)
        
      case 'delete':
        return this.deleteLiterature(literatureIds)
        
      default:
        return {
          success: false,
          message: '不支持的操作类型',
          processedCount: 0
        }
    }
  }

  // 获取批量操作的确认消息
  static getConfirmationMessage(operation: BatchOperation, count: number): string {
    switch (operation) {
      case 'delete':
        return `确定要删除 ${count} 篇文献吗？此操作不可撤销。`
      case 'archive':
        return `确定要归档 ${count} 篇文献吗？归档后的文献将不会出现在主列表中。`
      default:
        return `确定要对 ${count} 篇文献执行此操作吗？`
    }
  }

  // 检查操作是否需要确认
  static requiresConfirmation(operation: BatchOperation): boolean {
    return ['delete', 'archive'].includes(operation)
  }
}