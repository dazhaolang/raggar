/**
 * 智能搜索组件
 * 提供语义搜索、搜索建议、结果优化等高级功能
 */

import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Search,
  Filter,
  SortAsc,
  SortDesc,
  Clock,
  TrendingUp,
  Sparkles,
  X,
  ChevronDown,
  Lightbulb
} from 'lucide-react'
import { useDebounce } from '@/hooks/useDebounce'

interface SearchSuggestion {
  id: string
  text: string
  type: 'keyword' | 'phrase' | 'author' | 'journal' | 'field'
  frequency: number
  trending: boolean
}

interface SearchFilter {
  field: string
  operator: 'equals' | 'contains' | 'range' | 'in'
  value: any
  label: string
}

interface SearchResult {
  id: string
  title: string
  authors: string[]
  abstract: string
  relevanceScore: number
  highlightedText: string
  metadata: Record<string, any>
}

interface IntelligentSearchProps {
  onSearch: (query: string, filters: SearchFilter[]) => void
  onResultSelect: (result: SearchResult) => void
  placeholder?: string
  showAdvancedFilters?: boolean
  enableSemanticSearch?: boolean
}

const IntelligentSearch: React.FC<IntelligentSearchProps> = ({
  onSearch,
  onResultSelect,
  placeholder = "输入关键词开始智能搜索...",
  showAdvancedFilters = true,
  enableSemanticSearch = true
}) => {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [filters, setFilters] = useState<SearchFilter[]>([])
  const [searchHistory, setSearchHistory] = useState<string[]>([])
  const [searchMode, setSearchMode] = useState<'keyword' | 'semantic' | 'hybrid'>('hybrid')
  const [sortBy, setSortBy] = useState<'relevance' | 'date' | 'citations'>('relevance')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  
  const inputRef = useRef<HTMLInputElement>(null)
  const debouncedQuery = useDebounce(query, 300)

  // 获取搜索建议
  useEffect(() => {
    if (debouncedQuery.length >= 2) {
      fetchSearchSuggestions(debouncedQuery)
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
  }, [debouncedQuery])

  // 加载搜索历史
  useEffect(() => {
    const history = localStorage.getItem('search_history')
    if (history) {
      setSearchHistory(JSON.parse(history))
    }
  }, [])

  const fetchSearchSuggestions = async (searchQuery: string) => {
    try {
      const response = await fetch('/api/search/suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          query: searchQuery,
          limit: 10,
          include_trending: true
        })
      })

      if (response.ok) {
        const suggestionsData = await response.json()
        setSuggestions(suggestionsData.suggestions)
        setShowSuggestions(true)
      }
    } catch (error) {
      console.error('获取搜索建议失败:', error)
    }
  }

  const handleSearch = () => {
    if (!query.trim()) return

    // 保存搜索历史
    const newHistory = [query, ...searchHistory.filter(h => h !== query)].slice(0, 10)
    setSearchHistory(newHistory)
    localStorage.setItem('search_history', JSON.stringify(newHistory))

    // 执行搜索
    onSearch(query, filters)
    setShowSuggestions(false)

    // 记录搜索行为
    recordSearchBehavior(query, searchMode, filters)
  }

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    setQuery(suggestion.text)
    setShowSuggestions(false)
    
    // 延迟执行搜索，让用户看到选中的建议
    setTimeout(() => {
      onSearch(suggestion.text, filters)
    }, 100)
  }

  const addFilter = (filter: SearchFilter) => {
    setFilters(prev => [...prev, filter])
  }

  const removeFilter = (index: number) => {
    setFilters(prev => prev.filter((_, i) => i !== index))
  }

  const recordSearchBehavior = async (searchQuery: string, mode: string, appliedFilters: SearchFilter[]) => {
    try {
      await fetch('/api/analytics/search-behavior', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          query: searchQuery,
          search_mode: mode,
          filters_applied: appliedFilters.length,
          timestamp: new Date().toISOString()
        })
      })
    } catch (error) {
      console.error('记录搜索行为失败:', error)
    }
  }

  const getSearchModeIcon = () => {
    switch (searchMode) {
      case 'keyword':
        return <Search className="h-4 w-4" />
      case 'semantic':
        return <Sparkles className="h-4 w-4" />
      case 'hybrid':
        return <TrendingUp className="h-4 w-4" />
      default:
        return <Search className="h-4 w-4" />
    }
  }

  return (
    <div className="relative space-y-4">
      {/* 主搜索栏 */}
      <div className="relative">
        <div className="flex space-x-2">
          <div className="relative flex-1">
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
              {getSearchModeIcon()}
            </div>
            
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              onFocus={() => setShowSuggestions(suggestions.length > 0)}
              placeholder={placeholder}
              className="pl-10 pr-4"
            />
            
            {query && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                onClick={() => {
                  setQuery('')
                  setSuggestions([])
                  setShowSuggestions(false)
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
          
          <Button onClick={handleSearch} disabled={!query.trim()}>
            搜索
          </Button>
        </div>

        {/* 搜索建议下拉 */}
        <AnimatePresence>
          {showSuggestions && suggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full left-0 right-0 z-50 mt-1"
            >
              <Card className="shadow-lg">
                <CardContent className="p-2">
                  <div className="space-y-1">
                    {suggestions.map((suggestion) => (
                      <motion.button
                        key={suggestion.id}
                        whileHover={{ backgroundColor: 'rgb(243, 244, 246)' }}
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="w-full text-left p-2 rounded-md hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <Search className="h-3 w-3 text-gray-400" />
                            <span className="text-sm">{suggestion.text}</span>
                            {suggestion.trending && (
                              <Badge variant="secondary" className="text-xs">
                                <TrendingUp className="h-2 w-2 mr-1" />
                                热门
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs text-gray-500">{suggestion.frequency}</span>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                  
                  {/* 搜索历史 */}
                  {searchHistory.length > 0 && (
                    <>
                      <div className="border-t pt-2 mt-2">
                        <div className="text-xs text-gray-500 mb-1">最近搜索</div>
                        <div className="space-y-1">
                          {searchHistory.slice(0, 3).map((historyItem, index) => (
                            <button
                              key={index}
                              onClick={() => {
                                setQuery(historyItem)
                                setShowSuggestions(false)
                              }}
                              className="w-full text-left p-1 text-sm text-gray-600 hover:text-gray-900 transition-colors flex items-center space-x-2"
                            >
                              <Clock className="h-3 w-3" />
                              <span>{historyItem}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 搜索选项和过滤器 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {/* 搜索模式选择 */}
          {enableSemanticSearch && (
            <Select value={searchMode} onValueChange={(value: any) => setSearchMode(value)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="keyword">关键词</SelectItem>
                <SelectItem value="semantic">语义搜索</SelectItem>
                <SelectItem value="hybrid">智能混合</SelectItem>
              </SelectContent>
            </Select>
          )}

          {/* 排序选择 */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                {sortOrder === 'desc' ? <SortDesc className="h-4 w-4 mr-1" /> : <SortAsc className="h-4 w-4 mr-1" />}
                排序
                <ChevronDown className="h-3 w-3 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>排序方式</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSortBy('relevance')}>
                相关性
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortBy('date')}>
                发表时间
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortBy('citations')}>
                引用次数
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSortOrder('desc')}>
                降序
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortOrder('asc')}>
                升序
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* 高级过滤器 */}
          {showAdvancedFilters && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-1" />
                  过滤器
                  {filters.length > 0 && (
                    <Badge variant="secondary" className="ml-1 h-4 text-xs">
                      {filters.length}
                    </Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-64">
                <DropdownMenuLabel>添加过滤条件</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => addFilter({
                  field: 'publication_year',
                  operator: 'range',
                  value: [2020, 2024],
                  label: '发表年份: 2020-2024'
                })}>
                  发表年份
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => addFilter({
                  field: 'journal_impact',
                  operator: 'range',
                  value: [5, 50],
                  label: '影响因子: 5-50'
                })}>
                  期刊影响因子
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => addFilter({
                  field: 'open_access',
                  operator: 'equals',
                  value: true,
                  label: '开放获取'
                })}>
                  开放获取
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => addFilter({
                  field: 'has_pdf',
                  operator: 'equals',
                  value: true,
                  label: '包含PDF'
                })}>
                  包含全文
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* 智能建议按钮 */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => showSmartSuggestions()}
          className="text-blue-600 hover:text-blue-700"
        >
          <Lightbulb className="h-4 w-4 mr-1" />
          智能建议
        </Button>
      </div>

      {/* 当前过滤器显示 */}
      {filters.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.map((filter, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              <Badge variant="outline" className="pr-1">
                {filter.label}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                  onClick={() => removeFilter(index)}
                >
                  <X className="h-2 w-2" />
                </Button>
              </Badge>
            </motion.div>
          ))}
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilters([])}
            className="h-6 text-xs text-gray-500"
          >
            清除全部
          </Button>
        </div>
      )}

      {/* 搜索模式说明 */}
      {enableSemanticSearch && (
        <div className="text-xs text-gray-600 bg-gray-50 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            {getSearchModeIcon()}
            <span className="font-medium">
              {searchMode === 'keyword' && '关键词搜索: 精确匹配关键词'}
              {searchMode === 'semantic' && '语义搜索: 理解查询意图，找到语义相关内容'}
              {searchMode === 'hybrid' && '智能混合: 结合关键词和语义搜索，提供最佳结果'}
            </span>
          </div>
        </div>
      )}
    </div>
  )

  function showSmartSuggestions() {
    // 基于用户历史和当前上下文生成智能搜索建议
    const smartSuggestions = generateSmartSuggestions()
    setSuggestions(smartSuggestions)
    setShowSuggestions(true)
  }

  function generateSmartSuggestions(): SearchSuggestion[] {
    // 基于搜索历史和用户兴趣生成建议
    const suggestions: SearchSuggestion[] = []
    
    // 相关领域建议
    suggestions.push({
      id: 'related_field_1',
      text: 'machine learning applications',
      type: 'field',
      frequency: 156,
      trending: true
    })
    
    // 热门关键词建议
    suggestions.push({
      id: 'trending_keyword_1',
      text: 'transformer architecture',
      type: 'keyword',
      frequency: 89,
      trending: true
    })
    
    // 基于历史的建议
    searchHistory.forEach((historyItem, index) => {
      if (index < 3) {
        suggestions.push({
          id: `history_${index}`,
          text: historyItem,
          type: 'phrase',
          frequency: 0,
          trending: false
        })
      }
    })
    
    return suggestions
  }
}

export default IntelligentSearch