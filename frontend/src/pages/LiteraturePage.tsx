/**
 * 文献管理页面
 */

import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Search,
  Filter,
  Download,
  Eye,
  Star,
  Calendar,
  Users,
  ExternalLink
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

import { literatureAPI } from '@/services/api-typed'
import { ErrorHandler } from '@/utils/errorHandling'
import { useToast } from '@/components/ui/use-toast'
import { Literature } from '@/types'
import LiteratureYearChart from '@/components/charts/LiteratureYearChart'
import JournalDistributionChart from '@/components/charts/JournalDistributionChart'
import AdvancedSearchDialog, { SearchFilters } from '@/components/features/AdvancedSearchDialog'
import SearchHistoryPanel from '@/components/features/SearchHistoryPanel'
import SearchSuggestions from '@/components/features/SearchSuggestions'
import BatchOperationPanel, { BatchOperation } from '@/components/features/BatchOperationPanel'
import LiteratureCard from '@/components/features/LiteratureCard'
import { useAdvancedSearch } from '@/hooks/useAdvancedSearch'
import { useBatchSelection } from '@/hooks/useBatchSelection'
import { BatchOperationService } from '@/services/batchOperations'

const LiteraturePage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>()
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedLiterature, setSelectedLiterature] = useState<Literature | null>(null)
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false)
  const [showSearchHistory, setShowSearchHistory] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  
  // 确保projectId存在且为数字
  const numericProjectId = projectId ? parseInt(projectId) : 0
  if (!numericProjectId) {
    throw new Error('无效的项目ID')
  }

  // 获取文献列表
  const { data: literatureResponse, isLoading, error } = useQuery({
    queryKey: ['project-literature', numericProjectId, currentPage],
    queryFn: async () => {
      try {
        return await literatureAPI.getProjectLiterature(numericProjectId, currentPage, 20)
      } catch (error) {
        ErrorHandler.showError(error, toast)
        throw error
      }
    },
    enabled: !!projectId
  })

  // 获取文献统计数据
  const { data: literatureStats } = useQuery({
    queryKey: ['literature-statistics', projectId],
    queryFn: () => literatureAPI.getStatistics(Number(projectId)),
    enabled: !!projectId
  })

  // 使用高级搜索Hook
  const {
    filteredLiterature,
    searchHistory,
    currentFilters,
    isLoading: searchLoading,
    applyFilters,
    clearFilters,
    toggleFavorite,
    deleteHistory,
    clearHistory,
    generateSuggestions
  } = useAdvancedSearch({ 
    literature, 
    projectId: Number(projectId) 
  })

  // 使用批量选择Hook
  const {
    selectedItems,
    isSelectionMode,
    selectedCount,
    toggleItem,
    selectRange,
    selectAll,
    selectNone,
    resetSelection,
    isItemSelected,
    setIsSelectionMode
  } = useBatchSelection(filteredLiterature)

  // 生成搜索建议
  const suggestions = React.useMemo(() => {
    return generateSuggestions(searchTerm)
  }, [searchTerm, generateSuggestions])

  // 处理简单搜索
  const handleSimpleSearch = (term: string) => {
    if (term.trim()) {
      const simpleFilters: SearchFilters = {
        keywords: [term],
        title: term,
        authors: [],
        abstract: term,
        journals: [],
        yearRange: {},
        minCitations: 0,
        minQualityScore: 0,
        processingStatus: [],
        sortBy: 'relevance',
        sortOrder: 'desc'
      }
      applyFilters(simpleFilters, term)
    } else {
      clearFilters()
    }
  }

  // 处理批量操作
  const handleBatchOperation = async (operation: BatchOperation, itemIds: number[]) => {
    try {
      const result = await BatchOperationService.executeBatchOperation(operation, itemIds)
      
      if (result.success) {
        // 刷新文献列表
        // 这里应该重新获取数据或更新本地状态
        console.log('Batch operation completed:', result)
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('Batch operation failed:', error)
      throw error
    }
  }

  // 查看文献详情
  const handleViewDetails = (literature: Literature) => {
    setSelectedLiterature(literature)
    // 这里可以打开详情对话框或导航到详情页
  }

  // 快速操作
  const handleQuickAction = async (action: string, literature: Literature) => {
    try {
      await handleBatchOperation(action as BatchOperation, [literature.id])
    } catch (error) {
      // 错误已在handleBatchOperation中处理
    }
  }

  const getQualityColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100'
    if (score >= 60) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  const getQualityText = (score: number) => {
    if (score >= 80) return '高质量'
    if (score >= 60) return '中等质量'
    return '低质量'
  }

  return (
    <div className="space-y-6">
      {/* 页面头部 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-center"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">文献库</h1>
          <p className="text-gray-600">管理和浏览项目相关文献</p>
        </div>
        
                  <div className="flex space-x-2 mt-4 md:mt-0">
            <Button 
              variant="outline"
              onClick={() => setIsSelectionMode(!isSelectionMode)}
            >
              <CheckSquare className="mr-2 h-4 w-4" />
              {isSelectionMode ? '退出选择' : '批量选择'}
            </Button>
            
            <Button variant="outline">
              <Filter className="mr-2 h-4 w-4" />
              筛选
            </Button>
            
            <Button 
              variant="outline"
              onClick={() => handleBatchOperation('export', Array.from(selectedItems))}
              disabled={selectedCount === 0}
            >
              <Download className="mr-2 h-4 w-4" />
              导出 {selectedCount > 0 ? `(${selectedCount})` : ''}
            </Button>
          </div>
      </motion.div>

      {/* 搜索和统计 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-4"
      >
        {/* 搜索栏 */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="搜索文献标题、作者、关键词..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value)
                  setShowSuggestions(e.target.value.length > 0)
                }}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleSimpleSearch(searchTerm)
                    setShowSuggestions(false)
                  }
                }}
                onFocus={() => setShowSuggestions(searchTerm.length > 0)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="pl-10 pr-20"
              />
              
              {/* 搜索建议 */}
              <SearchSuggestions
                query={searchTerm}
                suggestions={suggestions}
                onSelectSuggestion={(suggestion) => {
                  setSearchTerm(suggestion)
                  handleSimpleSearch(suggestion)
                  setShowSuggestions(false)
                }}
                isVisible={showSuggestions}
              />
              
              {/* 清除搜索按钮 */}
              {searchTerm && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute right-12 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                  onClick={() => {
                    setSearchTerm('')
                    clearFilters()
                  }}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
              
              {/* 搜索按钮 */}
              <Button
                size="sm"
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8"
                onClick={() => handleSimpleSearch(searchTerm)}
              >
                <Search className="h-3 w-3" />
              </Button>
            </div>
          </div>
          
          <div className="flex space-x-2">
            <Button 
              variant="outline"
              onClick={() => setShowAdvancedSearch(true)}
            >
              <Filter className="mr-2 h-4 w-4" />
              高级搜索
            </Button>
            
            <Button 
              variant="outline"
              onClick={() => setShowSearchHistory(!showSearchHistory)}
            >
              <Clock className="mr-2 h-4 w-4" />
              搜索历史
            </Button>
          </div>
        </div>

        {/* 当前筛选条件显示 */}
        {currentFilters && (
          <div className="flex items-center space-x-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <Filter className="h-4 w-4 text-blue-600" />
            <span className="text-sm text-blue-800 font-medium">已应用筛选条件</span>
            
            <div className="flex flex-wrap gap-1 ml-2">
              {currentFilters.keywords?.map(keyword => (
                <Badge key={keyword} variant="secondary" className="text-xs">
                  {keyword}
                </Badge>
              ))}
              
              {currentFilters.yearRange?.start && (
                <Badge variant="secondary" className="text-xs">
                  {currentFilters.yearRange.start}-{currentFilters.yearRange.end || new Date().getFullYear()}年
                </Badge>
              )}
              
              {currentFilters.minCitations > 0 && (
                <Badge variant="secondary" className="text-xs">
                  引用≥{currentFilters.minCitations}
                </Badge>
              )}
            </div>
            
            <Button
              size="sm"
              variant="ghost"
              onClick={clearFilters}
              className="ml-auto"
            >
              <X className="h-3 w-3 mr-1" />
              清除
            </Button>
          </div>
        )}
        
        {/* 统计信息 */}
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div className="flex items-center space-x-4">
            <span>共 {filteredLiterature.length} 篇文献</span>
            <span>•</span>
            <span>{literature.filter((lit: Literature) => lit.is_processed).length} 篇已处理</span>
            {currentFilters && (
              <>
                <span>•</span>
                <span className="text-blue-600">已筛选</span>
              </>
            )}
          </div>
          
          {searchLoading && (
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
              <span>搜索中...</span>
            </div>
          )}
        </div>
      </motion.div>

      {/* 搜索历史面板 */}
      {showSearchHistory && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <SearchHistoryPanel
            searchHistory={searchHistory}
            onApplySearch={(filters) => {
              applyFilters(filters)
              setShowSearchHistory(false)
            }}
            onToggleFavorite={toggleFavorite}
            onDeleteHistory={deleteHistory}
            onClearHistory={clearHistory}
          />
        </motion.div>
      )}

      {/* 文献列表 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-4"
      >
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded mb-2 w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredLiterature.length > 0 ? (
          <div className="space-y-4">
            {/* 批量操作工具栏 */}
            {isSelectionMode && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="sticky top-0 z-30 bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <Checkbox
                      checked={selectedCount === filteredLiterature.length && filteredLiterature.length > 0}
                      ref={(ref) => {
                        if (ref) {
                          ref.indeterminate = selectedCount > 0 && selectedCount < filteredLiterature.length
                        }
                      }}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          selectAll()
                        } else {
                          selectNone()
                        }
                      }}
                    />
                    
                    <span className="font-medium">
                      {selectedCount > 0 ? `已选择 ${selectedCount} 篇` : '选择文献'}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button size="sm" onClick={selectAll}>
                      全选
                    </Button>
                    <Button size="sm" variant="outline" onClick={selectNone}>
                      取消
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => setIsSelectionMode(false)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 文献卡片列表 */}
            {filteredLiterature.map((lit: Literature, index) => (
              <LiteratureCard
                key={lit.id}
                literature={lit}
                index={index}
                isSelected={isItemSelected(lit.id)}
                isSelectionMode={isSelectionMode}
                onToggleSelection={toggleItem}
                onRangeSelection={selectRange}
                onViewDetails={handleViewDetails}
                onQuickAction={handleQuickAction}
              />
            ))}
          </div>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">
                {searchTerm ? '未找到匹配的文献' : '还没有文献'}
              </h3>
              <p className="text-gray-500 mb-6">
                {searchTerm 
                  ? '尝试调整搜索关键词或清空搜索条件'
                  : '开始采集文献来构建您的研究知识库'
                }
              </p>
              {!searchTerm && (
                <Button>
                  <BookOpen className="mr-2 h-4 w-4" />
                  采集文献
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* 数据可视化图表 */}
      {literatureStats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          {/* 年份分布图 */}
          {literatureStats.year_distribution && literatureStats.year_distribution.length > 0 && (
            <LiteratureYearChart 
              data={literatureStats.year_distribution}
            />
          )}

          {/* 期刊分布图 */}
          {literatureStats.top_journals && literatureStats.top_journals.length > 0 && (
            <JournalDistributionChart 
              data={literatureStats.top_journals}
            />
          )}
        </motion.div>
      )}

      {/* 分页 */}
      {filteredLiterature.length > 20 && (
        <div className="flex justify-center">
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            >
              上一页
            </Button>
            <Button variant="outline">
              第 {currentPage} 页
            </Button>
            <Button 
              variant="outline"
              onClick={() => setCurrentPage(prev => prev + 1)}
            >
              下一页
            </Button>
          </div>
        </div>
      )}

      {/* 批量操作面板 */}
      <BatchOperationPanel
        selectedItems={selectedItems}
        allItems={filteredLiterature}
        onSelectionChange={(selected) => {
          // 更新选择状态的逻辑
          const newSelectedSet = new Set(selected)
          // 这里需要调用useBatchSelection的相关方法
          if (newSelectedSet.size === 0) {
            selectNone()
          } else if (newSelectedSet.size === filteredLiterature.length) {
            selectAll()
          }
        }}
        onBatchOperation={handleBatchOperation}
        isVisible={isSelectionMode && selectedCount > 0}
      />

      {/* 高级搜索对话框 */}
      <AdvancedSearchDialog
        open={showAdvancedSearch}
        onOpenChange={setShowAdvancedSearch}
        onSearch={applyFilters}
        currentFilters={currentFilters || undefined}
      />
    </div>
  )
}

export default LiteraturePage