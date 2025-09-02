/**
 * 搜索历史面板
 */

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Clock, 
  Search, 
  X, 
  Star,
  RotateCcw
} from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SearchFilters } from './AdvancedSearchDialog'

interface SearchHistory {
  id: string
  query: string
  filters: SearchFilters
  timestamp: Date
  resultCount: number
  isFavorite: boolean
}

interface SearchHistoryPanelProps {
  searchHistory: SearchHistory[]
  onApplySearch: (filters: SearchFilters) => void
  onToggleFavorite: (historyId: string) => void
  onDeleteHistory: (historyId: string) => void
  onClearHistory: () => void
}

const SearchHistoryPanel: React.FC<SearchHistoryPanelProps> = ({
  searchHistory,
  onApplySearch,
  onToggleFavorite,
  onDeleteHistory,
  onClearHistory
}) => {
  // 按时间分组搜索历史
  const groupedHistory = React.useMemo(() => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)

    const groups = {
      favorites: searchHistory.filter(h => h.isFavorite),
      today: searchHistory.filter(h => h.timestamp >= today && !h.isFavorite),
      yesterday: searchHistory.filter(h => h.timestamp >= yesterday && h.timestamp < today && !h.isFavorite),
      thisWeek: searchHistory.filter(h => h.timestamp >= weekAgo && h.timestamp < yesterday && !h.isFavorite),
      older: searchHistory.filter(h => h.timestamp < weekAgo && !h.isFavorite)
    }

    return groups
  }, [searchHistory])

  const formatSearchSummary = (filters: SearchFilters) => {
    const parts = []
    
    if (filters.keywords?.length > 0) {
      parts.push(`关键词: ${filters.keywords.slice(0, 2).join(', ')}${filters.keywords.length > 2 ? '...' : ''}`)
    }
    
    if (filters.authors?.length > 0) {
      parts.push(`作者: ${filters.authors[0]}${filters.authors.length > 1 ? '等' : ''}`)
    }
    
    if (filters.yearRange?.start) {
      const endYear = filters.yearRange.end || new Date().getFullYear()
      parts.push(`${filters.yearRange.start}-${endYear}年`)
    }
    
    if (filters.minCitations > 0) {
      parts.push(`引用≥${filters.minCitations}`)
    }

    return parts.length > 0 ? parts.join(' | ') : '基础搜索'
  }

  const HistoryGroup: React.FC<{ title: string; items: SearchHistory[]; icon?: React.ReactNode }> = ({ 
    title, 
    items, 
    icon 
  }) => {
    if (items.length === 0) return null

    return (
      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-gray-700 flex items-center">
          {icon}
          {title} ({items.length})
        </h4>
        
        <div className="space-y-2">
          {items.map((history) => (
            <motion.div
              key={history.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="group p-3 border border-gray-200 rounded-lg hover:border-primary/30 hover:bg-gray-50 transition-colors cursor-pointer"
              onClick={() => onApplySearch(history.filters)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <Search className="h-3 w-3 text-gray-400 flex-shrink-0" />
                    <span className="text-sm font-medium truncate">
                      {history.query || '高级搜索'}
                    </span>
                    {history.isFavorite && (
                      <Star className="h-3 w-3 text-yellow-500 fill-current" />
                    )}
                  </div>
                  
                  <p className="text-xs text-gray-600 mb-2 line-clamp-2">
                    {formatSearchSummary(history.filters)}
                  </p>
                  
                  <div className="flex items-center space-x-3 text-xs text-gray-500">
                    <span>{history.resultCount} 个结果</span>
                    <span>•</span>
                    <span>{history.timestamp.toLocaleString('zh-CN')}</span>
                  </div>
                </div>
                
                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleFavorite(history.id)
                    }}
                    className="h-6 w-6 p-0"
                  >
                    <Star className={`h-3 w-3 ${history.isFavorite ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} />
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteHistory(history.id)
                    }}
                    className="h-6 w-6 p-0"
                  >
                    <X className="h-3 w-3 text-gray-400" />
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <Clock className="mr-2 h-5 w-5" />
            搜索历史
          </CardTitle>
          
          {searchHistory.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={onClearHistory}
            >
              <RotateCcw className="mr-2 h-3 w-3" />
              清空历史
            </Button>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {searchHistory.length === 0 ? (
          <div className="text-center py-8">
            <Search className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 text-sm">还没有搜索记录</p>
            <p className="text-gray-500 text-xs">开始搜索文献来建立搜索历史</p>
          </div>
        ) : (
          <div className="space-y-6 max-h-96 overflow-y-auto">
            <AnimatePresence>
              <HistoryGroup 
                title="收藏的搜索" 
                items={groupedHistory.favorites}
                icon={<Star className="mr-2 h-4 w-4 text-yellow-500" />}
              />
              
              <HistoryGroup 
                title="今天" 
                items={groupedHistory.today}
              />
              
              <HistoryGroup 
                title="昨天" 
                items={groupedHistory.yesterday}
              />
              
              <HistoryGroup 
                title="本周内" 
                items={groupedHistory.thisWeek}
              />
              
              <HistoryGroup 
                title="更早" 
                items={groupedHistory.older}
              />
            </AnimatePresence>
          </div>
        )}

        {/* 搜索统计 */}
        {searchHistory.length > 0 && (
          <div className="pt-4 border-t">
            <div className="grid grid-cols-3 gap-4 text-center text-sm">
              <div>
                <div className="font-semibold text-primary">
                  {searchHistory.length}
                </div>
                <div className="text-gray-600 text-xs">总搜索次数</div>
              </div>
              <div>
                <div className="font-semibold text-primary">
                  {groupedHistory.favorites.length}
                </div>
                <div className="text-gray-600 text-xs">收藏搜索</div>
              </div>
              <div>
                <div className="font-semibold text-primary">
                  {Math.round(searchHistory.reduce((sum, h) => sum + h.resultCount, 0) / searchHistory.length)}
                </div>
                <div className="text-gray-600 text-xs">平均结果数</div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default SearchHistoryPanel