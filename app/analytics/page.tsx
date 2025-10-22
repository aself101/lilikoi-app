"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MetricCards } from "@/components/dashboard/metric-cards"
import { HarvestTrendChart } from "@/components/charts/harvest-trend-chart"
import { Button } from "@/components/ui/button"
import { Download, RefreshCw } from "lucide-react"

interface AnalyticsData {
  metrics: {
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
  trendData: Array<{
    date: string
    weight: number
    count: number
    fruitCount: number
    liquidOz: number
    smallCount: number
    largeCount: number
  }>
  locationBreakdown: Array<{
    id: string
    name: string
    treeCount: number
    totalWeight: number
    totalFruitCount: number
    totalLiquidOz: number
    averagePerTree: number
    averageFruitPerTree: number
    averageLiquidPerTree: number
    harvestCount: number
  }>
  period: string
}

async function fetchAnalytics(period: string, locationId?: string): Promise<AnalyticsData> {
  const params = new URLSearchParams({ period })
  if (locationId) params.set('locationId', locationId)
  
  const response = await fetch(`/api/harvests/analytics?${params}`)
  if (!response.ok) throw new Error('Failed to fetch analytics')
  return response.json()
}

async function fetchLocations() {
  const response = await fetch('/api/locations')
  if (!response.ok) throw new Error('Failed to fetch locations')
  return response.json()
}

const periodOptions = [
  { value: '7days', label: 'Last 7 Days' },
  { value: '30days', label: 'Last 30 Days' },
  { value: '3months', label: 'Last 3 Months' },
  { value: '6months', label: 'Last 6 Months' },
  { value: '1year', label: 'Last Year' },
  { value: '24months', label: 'Last 24 Months' },
  { value: 'alltime', label: 'All Time' },
]

export default function AnalyticsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState('30days')
  const [selectedLocation, setSelectedLocation] = useState<string>('all')

  const { data: analyticsData, isLoading: analyticsLoading, error, refetch } = useQuery({
    queryKey: ['analytics', selectedPeriod, selectedLocation],
    queryFn: () => fetchAnalytics(selectedPeriod, selectedLocation === 'all' ? undefined : selectedLocation),
    retry: 1,
  })

  const { data: locationsData } = useQuery({
    queryKey: ['locations'],
    queryFn: fetchLocations,
    retry: 1,
  })

  const locations = locationsData?.locations || []

  const handleExportReport = async () => {
    try {
      const params = new URLSearchParams({
        period: selectedPeriod,
        format: 'pdf',
        type: 'analytics'
      })
      if (selectedLocation && selectedLocation !== 'all') params.set('locationId', selectedLocation)

      const response = await fetch(`/api/export/pdf?${params}`)
      if (!response.ok) throw new Error('Export failed')
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `analytics-report-${selectedPeriod}.pdf`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Export failed:', error)
    }
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Error Loading Analytics</h1>
          <p className="text-red-600 mb-4">Failed to load analytics data. Please try again.</p>
          <Button onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Production Analytics</h1>
          <p className="text-gray-600">Track your harvest trends and production metrics</p>
        </div>
        <div className="flex gap-3 mt-4 md:mt-0">
          <Button onClick={handleExportReport} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
          <Button onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Time Period
          </label>
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periodOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Location Filter
          </label>
          <Select value={selectedLocation} onValueChange={setSelectedLocation}>
            <SelectTrigger>
              <SelectValue placeholder="All Locations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {locations.map((location: any) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-6">
        <MetricCards
          data={analyticsData?.metrics || {
            totalHarvest: 0,
            totalFruitCount: 0,
            totalSmallFruit: 0,
            totalLargeFruit: 0,
            totalLiquidOz: 0,
            averagePerTree: 0,
            averageFruitPerTree: 0,
            averageLiquidPerTree: 0,
            harvestCount: 0,
            growthRate: 0,
            fruitGrowthRate: 0,
            liquidGrowthRate: 0,
            totalTrees: 0
          }}
          isLoading={analyticsLoading}
        />

        <Card>
          <CardHeader>
            <CardTitle>Harvest Trends</CardTitle>
          </CardHeader>
          <CardContent>
            {analyticsLoading ? (
              <div className="h-80 bg-gray-100 rounded-lg animate-pulse flex items-center justify-center">
                <p className="text-gray-500">Loading chart...</p>
              </div>
            ) : (
              <HarvestTrendChart 
                data={analyticsData?.trendData || []}
                period={selectedPeriod}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Location Performance</CardTitle>
          </CardHeader>
          <CardContent>
            {analyticsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-16 bg-gray-100 rounded animate-pulse"></div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Location</th>
                      <th className="text-right py-2">Trees</th>
                      <th className="text-right py-2">Total Fruit</th>
                      <th className="text-right py-2">Total Liquid (oz)</th>
                      <th className="text-right py-2">Fruit/Tree</th>
                      <th className="text-right py-2">Liquid/Tree (oz)</th>
                      <th className="text-right py-2">Harvests</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analyticsData?.locationBreakdown.map((location) => (
                      <tr key={location.id} className="border-b">
                        <td className="py-2 font-medium">{location.name}</td>
                        <td className="text-right py-2">{location.treeCount}</td>
                        <td className="text-right py-2">{location.totalFruitCount}</td>
                        <td className="text-right py-2">{location.totalLiquidOz.toFixed(1)}</td>
                        <td className="text-right py-2">{location.averageFruitPerTree.toFixed(1)}</td>
                        <td className="text-right py-2">{location.averageLiquidPerTree.toFixed(1)}</td>
                        <td className="text-right py-2">{location.harvestCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}