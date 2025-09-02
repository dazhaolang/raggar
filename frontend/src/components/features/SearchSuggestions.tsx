/**
 * 搜索建议组件
 */

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, 
  TrendingUp, 
  Clock, 
  Hash,
  ArrowRight
} from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface SearchSuggestion {
  text: string
  type: 'keyword' | 'author' | 'journal' | 'recent' | 'popular'
  frequency?: number
  category?: string
}

interface SearchSuggestionsProps {
  query: string
  suggestions: SearchSuggestion[]
  onSelectSuggestion: (suggestion: string) => void
  isVisible: boolean
}

const SearchSuggestions: React.FC<SearchSuggestionsProps> = ({
  query,
  suggestions,
  onSelectSuggestion,
  isVisible
}) => {
  const [highlightedIndex, setHighlightedIndex] = useState(-1)

  // 键盘导航
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isVisible || suggestions.length === 0) return

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setHighlightedIndex(prev => 
            prev < suggestions.length - 1 ? prev + 1 : 0
          )
          break
        case 'ArrowUp':
          e.preventDefault()
          setHighlightedIndex(prev => 
            prev > 0 ? prev - 1 : suggestions.length - 1
          )
          break
        case 'Enter':
          e.preventDefault()
          if (highlightedIndex >= 0) {
            onSelectSuggestion(suggestions[highlightedIndex].text)
          }
          break
        case 'Escape':
          setHighlightedIndex(-1)
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isVisible, suggestions, highlightedIndex, onSelectSuggestion])

  // 重置高亮索引
  useEffect(() => {
    setHighlightedIndex(-1)
  }, [query, suggestions])

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'keyword':
        return <Hash className="h-3 w-3" />
      case 'recent':
        return <Clock className="h-3 w-3" />
      case 'popular':
        return <TrendingUp className="h-3 w-3" />
      default:
        return <Search className="h-3 w-3" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'keyword':
        return 'text-blue-600 bg-blue-100'
      case 'author':
        return 'text-green-600 bg-green-100'
      case 'journal':
        return 'text-purple-600 bg-purple-100'
      case 'recent':
        return 'text-gray-600 bg-gray-100'
      case 'popular':
        return 'text-orange-600 bg-orange-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'keyword':
        return '关键词'
      case 'author':
        return '作者'
      case 'journal':
        return '期刊'
      case 'recent':
        return '最近'
      case 'popular':
        return '热门'
      default:
        return ''
    }
  }

  // 高亮匹配文本
  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text

    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
    const parts = text.split(regex)

    return parts.map((part, index) => 
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 text-yellow-900 px-1 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    )
  }

  if (!isVisible || suggestions.length === 0) {
    return null
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.2 }}
        className="absolute top-full left-0 right-0 z-50 mt-1"
      >
        <Card className="shadow-lg border-gray-200">
          <CardContent className="p-0">
            <div className="max-h-80 overflow-y-auto">
              {suggestions.map((suggestion, index) => (
                <motion.div
                  key={`${suggestion.type}-${suggestion.text}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className={`
                    flex items-center justify-between p-3 cursor-pointer transition-colors
                    ${index === highlightedIndex 
                      ? 'bg-primary/10 border-l-4 border-l-primary' 
                      : 'hover:bg-gray-50'
                    }
                    ${index > 0 ? 'border-t border-gray-100' : ''}
                  `}
                  onClick={() => onSelectSuggestion(suggestion.text)}
                >
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div className={`p-1 rounded ${getTypeColor(suggestion.type)}`}>
                      {getTypeIcon(suggestion.type)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {highlightText(suggestion.text, query)}
                      </div>
                      
                      {suggestion.category && (
                        <div className="text-xs text-gray-500 mt-1">
                          {suggestion.category}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {suggestion.frequency && (
                      <Badge variant="secondary" className="text-xs">
                        {suggestion.frequency}次
                      </Badge>
                    )}
                    
                    <Badge className={`text-xs ${getTypeColor(suggestion.type)}`}>
                      {getTypeLabel(suggestion.type)}
                    </Badge>
                    
                    <ArrowRight className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </motion.div>
              ))}
            </div>

            {/* 搜索提示 */}
            <div className="p-3 bg-gray-50 border-t text-xs text-gray-500">
              <div className="flex items-center justify-between">
                <span>使用 ↑↓ 键导航，Enter 选择</span>
                <span>{suggestions.length} 个建议</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  )
}

export default SearchSuggestions