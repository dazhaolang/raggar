/**
 * 使用统计图表组件
 */

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface UsageChartProps {
  data: any
}

const UsageChart: React.FC<UsageChartProps> = ({ data }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>使用趋势</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-lg">
          <div className="text-center">
            <p className="text-gray-500">图表组件</p>
            <p className="text-sm text-gray-400">（可集成 Recharts 或其他图表库）</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default UsageChart