/**
 * 文献年份分布图表
 */

import React from 'react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface YearData {
  year: number
  count: number
}

interface LiteratureYearChartProps {
  data: YearData[]
  title?: string
  description?: string
}

const LiteratureYearChart: React.FC<LiteratureYearChartProps> = ({
  data,
  title = "文献年份分布",
  description = "按发表年份统计的文献数量分布"
}) => {
  // 数据预处理和排序
  const sortedData = data
    .filter(item => item.year && item.count > 0)
    .sort((a, b) => a.year - b.year)

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold">{`${label}年`}</p>
          <p className="text-primary">
            <span className="inline-block w-3 h-3 bg-primary rounded-full mr-2"></span>
            {`文献数量: ${payload[0].value}篇`}
          </p>
        </div>
      )
    }
    return null
  }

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
            <BarChart
              data={sortedData}
              margin={{
                top: 20,
                right: 30,
                left: 20,
                bottom: 5,
              }}
            >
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
              <Bar 
                dataKey="count" 
                fill="hsl(var(--primary))"
                radius={[4, 4, 0, 0]}
                className="hover:opacity-80 transition-opacity"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        {/* 统计摘要 */}
        <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="font-semibold text-lg text-primary">
              {sortedData.reduce((sum, item) => sum + item.count, 0)}
            </div>
            <div className="text-gray-600">总文献数</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="font-semibold text-lg text-primary">
              {sortedData.length > 0 ? Math.min(...sortedData.map(d => d.year)) : '-'}
            </div>
            <div className="text-gray-600">最早年份</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="font-semibold text-lg text-primary">
              {sortedData.length > 0 ? Math.max(...sortedData.map(d => d.year)) : '-'}
            </div>
            <div className="text-gray-600">最新年份</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default LiteratureYearChart