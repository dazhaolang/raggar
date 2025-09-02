/**
 * 研究热点词云图
 */

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Hash, TrendingUp } from 'lucide-react'

interface KeywordData {
  keyword: string
  frequency: number
  trend: 'up' | 'down' | 'stable'
  category?: string
}

interface ResearchHotspotChartProps {
  data: KeywordData[]
  title?: string
  description?: string
}

const ResearchHotspotChart: React.FC<ResearchHotspotChartProps> = ({
  data,
  title = "研究热点分析",
  description = "基于文献关键词的研究热点和趋势分析"
}) => {
  // 数据预处理和分组
  const processedData = React.useMemo(() => {
    const sortedData = data
      .filter(item => item.keyword && item.frequency > 0)
      .sort((a, b) => b.frequency - a.frequency)
    
    const maxFreq = sortedData[0]?.frequency || 1
    
    return sortedData.map(item => ({
      ...item,
      normalizedSize: Math.max(0.5, (item.frequency / maxFreq) * 2) // 0.5-2倍大小
    }))
  }, [data])

  // 按频率分组
  const highFreq = processedData.filter(item => item.frequency >= processedData[0]?.frequency * 0.7)
  const mediumFreq = processedData.filter(item => 
    item.frequency < processedData[0]?.frequency * 0.7 && 
    item.frequency >= processedData[0]?.frequency * 0.3
  )
  const lowFreq = processedData.filter(item => item.frequency < processedData[0]?.frequency * 0.3)

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-3 w-3 text-green-500" />
      case 'down':
        return <TrendingUp className="h-3 w-3 text-red-500 rotate-180" />
      default:
        return <div className="h-3 w-3 rounded-full bg-gray-400" />
    }
  }

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up':
        return 'border-green-200 bg-green-50 text-green-800'
      case 'down':
        return 'border-red-200 bg-red-50 text-red-800'
      default:
        return 'border-gray-200 bg-gray-50 text-gray-800'
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Hash className="mr-2 h-5 w-5 text-primary" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* 词云式展示 */}
        <div className="min-h-60 p-4 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg">
          <div className="flex flex-wrap gap-2 items-center justify-center">
            {processedData.slice(0, 30).map((item, index) => (
              <div
                key={index}
                className={`
                  inline-flex items-center gap-1 px-3 py-1 rounded-full border cursor-pointer
                  transition-all duration-200 hover:scale-105 hover:shadow-md
                  ${getTrendColor(item.trend)}
                `}
                style={{
                  fontSize: `${0.75 + item.normalizedSize * 0.5}rem`,
                  fontWeight: Math.round(400 + item.normalizedSize * 200)
                }}
                title={`${item.keyword}: ${item.frequency}次出现`}
              >
                <span>{item.keyword}</span>
                {getTrendIcon(item.trend)}
                <span className="text-xs opacity-75">
                  {item.frequency}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 分类统计 */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 高频关键词 */}
          <div>
            <h4 className="font-semibold text-sm mb-3 text-green-700">
              🔥 高频热点 ({highFreq.length})
            </h4>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {highFreq.slice(0, 8).map((item, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-green-800">{item.keyword}</span>
                  <div className="flex items-center space-x-1">
                    {getTrendIcon(item.trend)}
                    <span className="text-green-600">{item.frequency}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 中频关键词 */}
          <div>
            <h4 className="font-semibold text-sm mb-3 text-blue-700">
              📈 中频词汇 ({mediumFreq.length})
            </h4>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {mediumFreq.slice(0, 8).map((item, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-blue-800">{item.keyword}</span>
                  <div className="flex items-center space-x-1">
                    {getTrendIcon(item.trend)}
                    <span className="text-blue-600">{item.frequency}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 新兴关键词 */}
          <div>
            <h4 className="font-semibold text-sm mb-3 text-purple-700">
              🌟 新兴方向 ({lowFreq.filter(item => item.trend === 'up').length})
            </h4>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {lowFreq
                .filter(item => item.trend === 'up')
                .slice(0, 8)
                .map((item, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <span className="font-medium text-purple-800">{item.keyword}</span>
                    <div className="flex items-center space-x-1">
                      {getTrendIcon(item.trend)}
                      <span className="text-purple-600">{item.frequency}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* 洞察总结 */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-semibold text-blue-800 mb-2">🔍 热点洞察</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-700">
            <div>
              <span className="font-medium">最热关键词:</span>
              <span className="ml-2">{processedData[0]?.keyword || '-'}</span>
            </div>
            <div>
              <span className="font-medium">上升趋势:</span>
              <span className="ml-2">
                {processedData.filter(item => item.trend === 'up').length}个关键词
              </span>
            </div>
            <div>
              <span className="font-medium">研究广度:</span>
              <span className="ml-2">{processedData.length}个不同方向</span>
            </div>
            <div>
              <span className="font-medium">热点集中度:</span>
              <span className="ml-2">
                {highFreq.length > 0 ? '高' : mediumFreq.length > 5 ? '中' : '低'}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default ResearchHotspotChart