"use client"

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
  Legend
} from "recharts"

interface TrendData {
  date: string
  weight: number
  count: number
  fruitCount: number
  liquidOz: number
  smallCount: number
  largeCount: number
}

interface HarvestTrendChartProps {
  data: TrendData[]
  period: string
}

export function HarvestTrendChart({ data, period }: HarvestTrendChartProps) {
  const formatTooltip = (value: number, name: string) => {
    if (name === 'fruitCount') {
      return [`${value} fruits`, 'Total Fruit']
    }
    if (name === 'liquidOz') {
      return [`${value.toFixed(1)} oz`, 'Liquid Volume']
    }
    if (name === 'smallCount') {
      return [`${value} small`, 'Small Fruit']
    }
    if (name === 'largeCount') {
      return [`${value} large`, 'Large Fruit']
    }
    return [value, name]
  }

  const formatXAxis = (tickItem: string) => {
    return tickItem
  }

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            tickFormatter={formatXAxis}
          />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 12 }}
            label={{ value: 'Fruit Count', angle: -90, position: 'insideLeft' }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fontSize: 12 }}
            label={{ value: 'Liquid (oz)', angle: 90, position: 'insideRight' }}
          />
          <Tooltip
            formatter={formatTooltip}
            labelStyle={{ color: '#374151' }}
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
            }}
          />
          <Legend />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="fruitCount"
            stroke="#059669"
            strokeWidth={2}
            name="Total Fruit"
            dot={{ r: 4 }}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="liquidOz"
            stroke="#0ea5e9"
            strokeWidth={2}
            name="Liquid Volume (oz)"
            dot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}