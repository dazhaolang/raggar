/**
 * 高级搜索Hook
 */

import { useState, useEffect, useCallback } from 'react'
import { SearchFilters } from '@/components/features/AdvancedSearchDialog'
import { Literature } from '@/types'

interface SearchHistory {
  id: string
  query: string
  filters: SearchFilters
  timestamp: Date
  resultCount: number
  isFavorite: boolean
}

interface UseAdvancedSearchOptions {
  literature: Literature[]
  projectId: number
}

export const useAdvancedSearch = ({ literature, projectId }: UseAdvancedSearchOptions) => {
  const [filteredLiterature, setFilteredLiterature] = useState<Literature[]>(literature)
  const [searchHistory, setSearchHistory] = useState<SearchHistory[]>([])
  const [currentFilters, setCurrentFilters] = useState<SearchFilters | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // 从localStorage加载搜索历史
  useEffect(() => {
    const savedHistory = localStorage.getItem(`search-history-${projectId}`)
    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory)
        setSearchHistory(parsed.map((h: any) => ({
          ...h,
          timestamp: new Date(h.timestamp)
        })))
      } catch (error) {
        console.error('加载搜索历史失败:', error)
      }
    }
  }, [projectId])

  // 保存搜索历史到localStorage
  const saveSearchHistory = useCallback((history: SearchHistory[]) => {
    try {
      localStorage.setItem(`search-history-${projectId}`, JSON.stringify(history))
    } catch (error) {
      console.error('保存搜索历史失败:', error)
    }
  }, [projectId])

  // 应用搜索筛选
  const applyFilters = useCallback((filters: SearchFilters, query: string = '') => {
    setIsLoading(true)
    setCurrentFilters(filters)

    try {
      let filtered = [...literature]

      // 关键词筛选
      if (filters.keywords && filters.keywords.length > 0) {
        filtered = filtered.filter(lit => 
          filters.keywords.some(keyword => 
            lit.title.toLowerCase().includes(keyword.toLowerCase()) ||
            lit.abstract?.toLowerCase().includes(keyword.toLowerCase()) ||
            lit.authors.some(author => author.toLowerCase().includes(keyword.toLowerCase()))
          )
        )
      }

      // 标题筛选
      if (filters.title) {
        filtered = filtered.filter(lit => 
          lit.title.toLowerCase().includes(filters.title.toLowerCase())
        )
      }

      // 摘要筛选
      if (filters.abstract) {
        filtered = filtered.filter(lit => 
          lit.abstract?.toLowerCase().includes(filters.abstract.toLowerCase())
        )
      }

      // 作者筛选
      if (filters.authors && filters.authors.length > 0) {
        filtered = filtered.filter(lit =>
          filters.authors.some(author =>
            lit.authors.some(litAuthor => 
              litAuthor.toLowerCase().includes(author.toLowerCase())
            )
          )
        )
      }

      // 期刊筛选
      if (filters.journals && filters.journals.length > 0) {
        filtered = filtered.filter(lit =>
          lit.journal && filters.journals.some(journal =>
            lit.journal.toLowerCase().includes(journal.toLowerCase())
          )
        )
      }

      // 年份范围筛选
      if (filters.yearRange?.start || filters.yearRange?.end) {
        filtered = filtered.filter(lit => {
          if (!lit.publication_year) return false
          
          const start = filters.yearRange.start || 1900
          const end = filters.yearRange.end || new Date().getFullYear()
          
          return lit.publication_year >= start && lit.publication_year <= end
        })
      }

      // 引用数筛选
      if (filters.minCitations > 0) {
        filtered = filtered.filter(lit => 
          (lit.citation_count || 0) >= filters.minCitations
        )
      }

      if (filters.maxCitations) {
        filtered = filtered.filter(lit => 
          (lit.citation_count || 0) <= filters.maxCitations
        )
      }

      // 质量评分筛选
      if (filters.minQualityScore > 0) {
        filtered = filtered.filter(lit => 
          (lit.quality_score || 0) >= filters.minQualityScore
        )
      }

      // 处理状态筛选
      if (filters.processingStatus && filters.processingStatus.length > 0) {
        filtered = filtered.filter(lit => {
          if (filters.processingStatus.includes('processed') && lit.is_processed) return true
          if (filters.processingStatus.includes('unprocessed') && !lit.is_processed) return true
          if (filters.processingStatus.includes('failed')) return false // 需要添加失败状态字段
          return false
        })
      }

      // 排序
      filtered.sort((a, b) => {
        let aValue: any, bValue: any

        switch (filters.sortBy) {
          case 'year':
            aValue = a.publication_year || 0
            bValue = b.publication_year || 0
            break
          case 'citations':
            aValue = a.citation_count || 0
            bValue = b.citation_count || 0
            break
          case 'quality':
            aValue = a.quality_score || 0
            bValue = b.quality_score || 0
            break
          case 'title':
            aValue = a.title.toLowerCase()
            bValue = b.title.toLowerCase()
            break
          default: // relevance
            aValue = a.relevance_score || a.quality_score || 0
            bValue = b.relevance_score || b.quality_score || 0
        }

        if (filters.sortOrder === 'asc') {
          return aValue > bValue ? 1 : -1
        } else {
          return aValue < bValue ? 1 : -1
        }
      })

      setFilteredLiterature(filtered)

      // 保存到搜索历史
      const historyItem: SearchHistory = {
        id: Date.now().toString(),
        query: query || '高级搜索',
        filters,
        timestamp: new Date(),
        resultCount: filtered.length,
        isFavorite: false
      }

      setSearchHistory(prev => {
        const updated = [historyItem, ...prev.slice(0, 49)] // 保留最近50条
        saveSearchHistory(updated)
        return updated
      })

    } finally {
      setIsLoading(false)
    }
  }, [literature, saveSearchHistory])

  // 清空筛选
  const clearFilters = useCallback(() => {
    setCurrentFilters(null)
    setFilteredLiterature(literature)
  }, [literature])

  // 切换收藏状态
  const toggleFavorite = useCallback((historyId: string) => {
    setSearchHistory(prev => {
      const updated = prev.map(h => 
        h.id === historyId ? { ...h, isFavorite: !h.isFavorite } : h
      )
      saveSearchHistory(updated)
      return updated
    })
  }, [saveSearchHistory])

  // 删除搜索历史
  const deleteHistory = useCallback((historyId: string) => {
    setSearchHistory(prev => {
      const updated = prev.filter(h => h.id !== historyId)
      saveSearchHistory(updated)
      return updated
    })
  }, [saveSearchHistory])

  // 清空搜索历史
  const clearHistory = useCallback(() => {
    setSearchHistory([])
    localStorage.removeItem(`search-history-${projectId}`)
  }, [projectId])

  // 生成搜索建议
  const generateSuggestions = useCallback((query: string): SearchSuggestion[] => {
    if (!query.trim()) return []

    const suggestions: SearchSuggestion[] = []
    const queryLower = query.toLowerCase()

    // 从文献中提取相关建议
    const keywordSet = new Set<string>()
    const authorSet = new Set<string>()
    const journalSet = new Set<string>()

    literature.forEach(lit => {
      // 关键词建议（从标题和摘要提取）
      const titleWords = lit.title.toLowerCase().split(/\s+/)
      const abstractWords = lit.abstract?.toLowerCase().split(/\s+/) || []
      
      [...titleWords, ...abstractWords].forEach(word => {
        if (word.length > 2 && word.includes(queryLower)) {
          keywordSet.add(word)
        }
      })

      // 作者建议
      lit.authors.forEach(author => {
        if (author.toLowerCase().includes(queryLower)) {
          authorSet.add(author)
        }
      })

      // 期刊建议
      if (lit.journal && lit.journal.toLowerCase().includes(queryLower)) {
        journalSet.add(lit.journal)
      }
    })

    // 添加关键词建议
    Array.from(keywordSet).slice(0, 5).forEach(keyword => {
      suggestions.push({
        text: keyword,
        type: 'keyword',
        category: '从文献中提取'
      })
    })

    // 添加作者建议
    Array.from(authorSet).slice(0, 3).forEach(author => {
      suggestions.push({
        text: author,
        type: 'author'
      })
    })

    // 添加期刊建议
    Array.from(journalSet).slice(0, 3).forEach(journal => {
      suggestions.push({
        text: journal,
        type: 'journal'
      })
    })

    // 添加历史搜索建议
    searchHistory
      .filter(h => h.query.toLowerCase().includes(queryLower))
      .slice(0, 3)
      .forEach(h => {
        suggestions.push({
          text: h.query,
          type: 'recent',
          frequency: h.resultCount
        })
      })

    return suggestions.slice(0, 12) // 最多12个建议
  }, [literature, searchHistory])

  return {
    filteredLiterature,
    searchHistory,
    currentFilters,
    isLoading,
    applyFilters,
    clearFilters,
    toggleFavorite,
    deleteHistory,
    clearHistory,
    generateSuggestions
  }
}