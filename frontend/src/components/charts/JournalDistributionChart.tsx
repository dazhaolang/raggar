/**
 * 期刊分布图表
 */

import React from 'react'
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip, 
  Legend 
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface JournalData {
  journal: string
  count: number
}

interface JournalDistributionChartProps {
  data: JournalData[]
  title?: string
  description?: string
}

// 预定义颜色方案
const COLORS = [
  '#3b82f6', // blue
  '#ef4444', // red
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // violet
  '#06b6d4', // cyan
  '#84cc16', // lime
  '#f97316', // orange
  '#ec4899', // pink
  '#6b7280', // gray
]

const JournalDistributionChart: React.FC<JournalDistributionChartProps> = ({
  data,
  title = "期刊分布",
  description = "文献在不同期刊中的分布情况"
}) => {
  // 数据预处理：取前10个期刊，其余归为"其他"
  const processedData = React.useMemo(() => {
    const sortedData = data
      .filter(item => item.journal && item.count > 0)
      .sort((a, b) => b.count - a.count)
    
    const top9 = sortedData.slice(0, 9)
    const others = sortedData.slice(9)
    
    const result = [...top9]
    
    if (others.length > 0) {
      const othersCount = others.reduce((sum, item) => sum + item.count, 0)
      result.push({
        journal: '其他期刊',
        count: othersCount
      })
    }
    
    return result
  }, [data])

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      const percentage = ((data.count / processedData.reduce((sum, item) => sum + item.count, 0)) * 100).toFixed(1)
      
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg max-w-xs">
          <p className="font-semibold text-sm mb-1">{data.journal}</p>
          <p className="text-primary text-sm">
            文献数量: {data.count}篇 ({percentage}%)
          </p>
        </div>
      )
    }
    return null
  }

  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    if (percent < 0.05) return null // 不显示小于5%的标签
    
    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize={12}
        fontWeight="bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  const totalCount = processedData.reduce((sum, item) => sum + item.count, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <div className="w-4 h-4 bg-primary rounded mr-2"></div>
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={processedData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomLabel}
                outerRadius={100}
                fill="#8884d8"
                dataKey="count"
              >
                {processedData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={COLORS[index % COLORS.length]}
                    className="hover:opacity-80 transition-opacity cursor-pointer"
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* 图例和统计 */}
        <div className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 图例 */}
            <div>
              <h4 className="font-semibold mb-2 text-sm">期刊列表</h4>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {processedData.map((item, index) => (
                  <div key={index} className="flex items-center text-xs">
                    <div 
                      className="w-3 h-3 rounded-full mr-2 flex-shrink-0"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="truncate flex-1" title={item.journal}>
                      {item.journal}
                    </span>
                    <span className="ml-2 text-gray-600 font-medium">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 统计摘要 */}
            <div>
              <h4 className="font-semibold mb-2 text-sm">统计摘要</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">总期刊数:</span>
                  <span className="font-medium">{data.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">总文献数:</span>
                  <span className="font-medium">{totalCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">平均每期刊:</span>
                  <span className="font-medium">
                    {data.length > 0 ? (totalCount / data.length).toFixed(1) : 0}篇
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">最多期刊:</span>
                  <span className="font-medium">
                    {processedData.length > 0 ? processedData[0].count : 0}篇
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default JournalDistributionChart