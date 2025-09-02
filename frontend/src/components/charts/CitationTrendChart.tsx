/**
 * 引用趋势图表
 */

import React from 'react'
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp } from 'lucide-react'

interface CitationData {
  year: number
  avgCitations: number
  totalCitations: number
  literatureCount: number
}

interface CitationTrendChartProps {
  data: CitationData[]
  title?: string
  description?: string
}

const CitationTrendChart: React.FC<CitationTrendChartProps> = ({
  data,
  title = "引用趋势分析",
  description = "文献引用数量随时间的变化趋势"
}) => {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold mb-2">{`${label}年`}</p>
          <div className="space-y-1">
            <p className="text-blue-600 text-sm">
              <span className="inline-block w-3 h-3 bg-blue-500 rounded-full mr-2"></span>
              平均引用: {payload[0]?.value?.toFixed(1)}次
            </p>
            <p className="text-green-600 text-sm">
              <span className="inline-block w-3 h-3 bg-green-500 rounded-full mr-2"></span>
              总引用: {payload[1]?.value}次
            </p>
            <p className="text-gray-600 text-sm">
              文献数量: {payload[0]?.payload?.literatureCount}篇
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  // 计算趋势指标
  const trendAnalysis = React.useMemo(() => {
    if (data.length < 2) return null
    
    const recent = data.slice(-3) // 最近3年
    const earlier = data.slice(0, -3) // 之前的年份
    
    if (recent.length === 0 || earlier.length === 0) return null
    
    const recentAvg = recent.reduce((sum, item) => sum + item.avgCitations, 0) / recent.length
    const earlierAvg = earlier.reduce((sum, item) => sum + item.avgCitations, 0) / earlier.length
    
    const trendDirection = recentAvg > earlierAvg ? 'up' : 'down'
    const trendPercentage = Math.abs((recentAvg - earlierAvg) / earlierAvg * 100)
    
    return {
      direction: trendDirection,
      percentage: trendPercentage,
      recentAvg,
      earlierAvg
    }
  }, [data])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <TrendingUp className="mr-2 h-5 w-5 text-primary" />
            {title}
          </div>
          
          {trendAnalysis && (
            <div className={`flex items-center text-sm ${
              trendAnalysis.direction === 'up' ? 'text-green-600' : 'text-red-600'
            }`}>
              <TrendingUp className={`h-4 w-4 mr-1 ${
                trendAnalysis.direction === 'down' ? 'rotate-180' : ''
              }`} />
              {trendAnalysis.direction === 'up' ? '上升' : '下降'} {trendAnalysis.percentage.toFixed(1)}%
            </div>
          )}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{
                top: 20,
                right: 30,
                left: 20,
                bottom: 5,
              }}
            >
              <defs>
                <linearGradient id="colorAvgCitations" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                </linearGradient>
                <linearGradient id="colorTotalCitations" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                dataKey="year" 
                tick={{ fontSize: 12 }}
                tickLine={{ stroke: '#e5e7eb' }}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                tickLine={{ stroke: '#e5e7eb' }}
              />
              <Tooltip content={<CustomTooltip />} />
              
              <Area
                type="monotone"
                dataKey="avgCitations"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="url(#colorAvgCitations)"
                name="平均引用"
              />
              
              <Line
                type="monotone"
                dataKey="totalCitations"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* 趋势分析 */}
        {trendAnalysis && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-semibold text-sm mb-2">趋势分析</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">近期平均引用:</span>
                <span className="ml-2 font-medium">{trendAnalysis.recentAvg.toFixed(1)}次</span>
              </div>
              <div>
                <span className="text-gray-600">早期平均引用:</span>
                <span className="ml-2 font-medium">{trendAnalysis.earlierAvg.toFixed(1)}次</span>
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              {trendAnalysis.direction === 'up' 
                ? '📈 引用趋势呈上升态势，研究热度增加'
                : '📉 引用趋势有所下降，可能需要关注新的研究方向'
              }
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default CitationTrendChart