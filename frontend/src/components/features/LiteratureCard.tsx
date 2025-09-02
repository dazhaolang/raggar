/**
 * 文献卡片组件（支持批量选择）
 */

import React from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Users,
  Calendar,
  Star,
  ExternalLink,
  Eye,
  CheckSquare,
  Square,
  MoreVertical,
  Trash2
} from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

import { Literature } from '@/types'

interface LiteratureCardProps {
  literature: Literature
  index: number
  isSelected: boolean
  isSelectionMode: boolean
  onToggleSelection: (id: number, index: number) => void
  onRangeSelection: (index: number) => void
  onViewDetails: (literature: Literature) => void
  onQuickAction: (action: string, literature: Literature) => void
}

const LiteratureCard: React.FC<LiteratureCardProps> = ({
  literature,
  index,
  isSelected,
  isSelectionMode,
  onToggleSelection,
  onRangeSelection,
  onViewDetails,
  onQuickAction
}) => {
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

  const handleCardClick = (e: React.MouseEvent) => {
    if (isSelectionMode) {
      e.preventDefault()
      
      if (e.shiftKey) {
        onRangeSelection(index)
      } else {
        onToggleSelection(literature.id, index)
      }
    } else {
      onViewDetails(literature)
    }
  }

  const handleCheckboxChange = (e: React.MouseEvent) => {
    e.stopPropagation()
    onToggleSelection(literature.id, index)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index }}
      className={`relative ${isSelected ? 'ring-2 ring-primary ring-opacity-50' : ''}`}
    >
      <Card 
        className={`
          hover:shadow-md transition-all duration-200 cursor-pointer
          ${isSelected ? 'border-primary bg-primary/5' : 'hover:border-gray-300'}
          ${isSelectionMode ? 'select-none' : ''}
        `}
        onClick={handleCardClick}
      >
        <CardContent className="p-6">
          <div className="flex items-start space-x-4">
            {/* 选择框 */}
            <AnimatePresence>
              {(isSelectionMode || isSelected) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex-shrink-0 mt-1"
                >
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={handleCheckboxChange}
                    onClick={handleCheckboxChange}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* 文献信息 */}
            <div className="flex-1 min-w-0">
              {/* 标题和质量评分 */}
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 flex-1 pr-2">
                  {literature.title}
                </h3>
                <Badge className={`ml-2 flex-shrink-0 ${getQualityColor(literature.quality_score)}`}>
                  {getQualityText(literature.quality_score)}
                </Badge>
              </div>

              {/* 作者信息 */}
              <div className="flex items-center space-x-4 mb-3 text-sm text-gray-600">
                <div className="flex items-center space-x-1">
                  <Users className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate">
                    {literature.authors.slice(0, 3).join(', ')}
                    {literature.authors.length > 3 && ' 等'}
                  </span>
                </div>
                
                {literature.publication_year && (
                  <div className="flex items-center space-x-1 flex-shrink-0">
                    <Calendar className="h-4 w-4" />
                    <span>{literature.publication_year}</span>
                  </div>
                )}
              </div>

              {/* 期刊和引用 */}
              <div className="flex items-center space-x-4 mb-3 text-sm text-gray-600">
                {literature.journal && (
                  <span className="font-medium truncate flex-1">
                    {literature.journal}
                  </span>
                )}
                
                <div className="flex items-center space-x-1 flex-shrink-0">
                  <Star className="h-4 w-4" />
                  <span>{literature.citation_count} 引用</span>
                </div>
              </div>

              {/* 摘要 */}
              {literature.abstract && (
                <p className="text-sm text-gray-700 line-clamp-3 mb-4">
                  {literature.abstract}
                </p>
              )}

              {/* 状态和操作 */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Badge variant={literature.is_processed ? "default" : "secondary"}>
                    {literature.is_processed ? "已处理" : "待处理"}
                  </Badge>
                  
                  {literature.relevance_score && (
                    <Badge variant="outline" className="text-xs">
                      相关性: {(literature.relevance_score * 10).toFixed(1)}/10
                    </Badge>
                  )}
                </div>

                {/* 快速操作按钮 */}
                {!isSelectionMode && (
                  <div className="flex items-center space-x-1">
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        onViewDetails(literature)
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    
                    {literature.source_url && (
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        asChild
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a href={literature.source_url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    )}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onQuickAction('favorite', literature)}>
                          <Star className="h-4 w-4 mr-2" />
                          添加收藏
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem onClick={() => onQuickAction('tag', literature)}>
                          <BookOpen className="h-4 w-4 mr-2" />
                          添加标签
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem onClick={() => onQuickAction('export', literature)}>
                          <ExternalLink className="h-4 w-4 mr-2" />
                          导出文献
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem 
                          onClick={() => onQuickAction('delete', literature)}
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          删除文献
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 选择模式下的快速信息 */}
          {isSelectionMode && isSelected && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-gray-200"
            >
              <div className="grid grid-cols-3 gap-4 text-xs text-gray-600">
                <div className="text-center">
                  <div className="font-semibold text-primary">
                    {literature.citation_count}
                  </div>
                  <div>引用数</div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-primary">
                    {literature.quality_score.toFixed(1)}
                  </div>
                  <div>质量评分</div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-primary">
                    {literature.publication_year || '-'}
                  </div>
                  <div>发表年份</div>
                </div>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default LiteratureCard