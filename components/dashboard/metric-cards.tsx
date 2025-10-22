"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, Apple, Droplet, Calendar, Scale } from "lucide-react"

interface AnalyticsData {
  totalHarvest: number
  totalFruitCount: number
  totalSmallFruit: number
  totalLargeFruit: number
  totalLiquidOz: number
  averagePerTree: number
  averageFruitPerTree: number
  averageLiquidPerTree: number
  harvestCount: number
  growthRate: number
  fruitGrowthRate: number
  liquidGrowthRate: number
  totalTrees: number
}

interface MetricCardsProps {
  data: AnalyticsData
  isLoading?: boolean
}

export function MetricCards({ data, isLoading }: MetricCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
              <div className="h-4 w-4 bg-gray-200 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mb-2" />
              <div className="h-3 w-24 bg-gray-200 rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const metrics = [
    {
      title: "Total Fruit Count",
      value: data.totalFruitCount.toString(),
      icon: Apple,
      description: `${data.totalSmallFruit} small, ${data.totalLargeFruit} large`,
    },
    {
      title: "Total Liquid Volume",
      value: `${data.totalLiquidOz.toFixed(1)} oz`,
      icon: Droplet,
      description: `${(data.totalLiquidOz / 128).toFixed(2)} gallons`,
    },
    {
      title: "Avg Fruit/Tree",
      value: `${data.averageFruitPerTree.toFixed(1)}`,
      icon: Apple,
      description: `Across ${data.totalTrees} trees`,
    },
    {
      title: "Avg Liquid/Tree",
      value: `${data.averageLiquidPerTree.toFixed(1)} oz`,
      icon: Droplet,
      description: `Across ${data.totalTrees} trees`,
    },
    {
      title: "Fruit Growth",
      value: `${data.fruitGrowthRate > 0 ? '+' : ''}${data.fruitGrowthRate.toFixed(1)}%`,
      icon: data.fruitGrowthRate >= 0 ? TrendingUp : TrendingDown,
      description: "vs previous period",
      trend: data.fruitGrowthRate >= 0 ? 'positive' : 'negative',
    },
    {
      title: "Liquid Growth",
      value: `${data.liquidGrowthRate > 0 ? '+' : ''}${data.liquidGrowthRate.toFixed(1)}%`,
      icon: data.liquidGrowthRate >= 0 ? TrendingUp : TrendingDown,
      description: "vs previous period",
      trend: data.liquidGrowthRate >= 0 ? 'positive' : 'negative',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {metrics.map((metric, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {metric.title}
            </CardTitle>
            <metric.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${
              metric.trend === 'positive' ? 'text-green-600' :
              metric.trend === 'negative' ? 'text-red-600' :
              'text-foreground'
            }`}>
              {metric.value}
            </div>
            <p className="text-xs text-muted-foreground">
              {metric.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}