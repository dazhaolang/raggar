/**
 * 虚拟化文献列表组件
 */

import React, { useMemo, useCallback } from 'react'
import { FixedSizeList as List } from 'react-window'
import InfiniteLoader from 'react-window-infinite-loader'
import { motion } from 'framer-motion'

import { Literature } from '@/types'
import LiteratureCard from './LiteratureCard'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

interface VirtualizedLiteratureListProps {
  literature: Literature[]
  hasNextPage: boolean
  isNextPageLoading: boolean
  loadNextPage: () => Promise<void>
  selectedItems: Set<number>
  isSelectionMode: boolean
  onToggleSelection: (id: number, index: number) => void
  onRangeSelection: (index: number) => void
  onViewDetails: (literature: Literature) => void
  onQuickAction: (action: string, literature: Literature) => void
  height?: number
  itemHeight?: number
}

const VirtualizedLiteratureList: React.FC<VirtualizedLiteratureListProps> = ({
  literature,
  hasNextPage,
  isNextPageLoading,
  loadNextPage,
  selectedItems,
  isSelectionMode,
  onToggleSelection,
  onRangeSelection,
  onViewDetails,
  onQuickAction,
  height = 600,
  itemHeight = 280
}) => {
  // 计算总项目数（包括加载中的项目）
  const itemCount = hasNextPage ? literature.length + 1 : literature.length

  // 检查项目是否已加载
  const isItemLoaded = useCallback((index: number) => {
    return !!literature[index]
  }, [literature])

  // 渲染单个文献项
  const renderItem = useCallback(({ index, style }: { index: number; style: React.CSSProperties }) => {
    const literature_item = literature[index]

    // 加载中的占位符
    if (!literature_item) {
      return (
        <div style={style} className="px-4">
          <Card className="animate-pulse">
            <CardContent className="p-6">
              <Skeleton className="h-6 w-3/4 mb-4" />
              <Skeleton className="h-4 w-1/2 mb-2" />
              <Skeleton className="h-4 w-2/3 mb-2" />
              <Skeleton className="h-20 w-full mb-4" />
              <div className="flex space-x-2">
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-6 w-20" />
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }

    return (
      <div style={style} className="px-4">
        <LiteratureCard
          literature={literature_item}
          index={index}
          isSelected={selectedItems.has(literature_item.id)}
          isSelectionMode={isSelectionMode}
          onToggleSelection={onToggleSelection}
          onRangeSelection={onRangeSelection}
          onViewDetails={onViewDetails}
          onQuickAction={onQuickAction}
        />
      </div>
    )
  }, [
    literature,
    selectedItems,
    isSelectionMode,
    onToggleSelection,
    onRangeSelection,
    onViewDetails,
    onQuickAction
  ])

  // 优化的InfiniteLoader配置
  const infiniteLoaderProps = useMemo(() => ({
    isItemLoaded,
    itemCount,
    loadMoreItems: loadNextPage,
    threshold: 15, // 提前15项开始加载
    minimumBatchSize: 20 // 每次最少加载20项
  }), [isItemLoaded, itemCount, loadNextPage])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full"
    >
      <InfiniteLoader {...infiniteLoaderProps}>
        {({ onItemsRendered, ref }) => (
          <List
            ref={ref}
            height={height}
            itemCount={itemCount}
            itemSize={itemHeight}
            onItemsRendered={onItemsRendered}
            overscanCount={5} // 预渲染5个项目
            className="scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
          >
            {renderItem}
          </List>
        )}
      </InfiniteLoader>

      {/* 加载状态指示器 */}
      {isNextPageLoading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-center py-8"
        >
          <div className="flex items-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="text-gray-600">加载更多文献...</span>
          </div>
        </motion.div>
      )}

      {/* 到达底部提示 */}
      {!hasNextPage && literature.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-8 text-gray-500"
        >
          <div className="inline-flex items-center space-x-2">
            <div className="w-12 h-px bg-gray-300"></div>
            <span className="text-sm">已显示全部 {literature.length} 篇文献</span>
            <div className="w-12 h-px bg-gray-300"></div>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}

export default VirtualizedLiteratureList