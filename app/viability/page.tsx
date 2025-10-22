"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts"
import { Calculator, TrendingUp, DollarSign, AlertTriangle, Plus } from "lucide-react"

interface ViabilityData {
  currentMetrics: {
    totalHarvests: number
    totalLiquidOz: number
    averagePerHarvest: number
    monthlyAverage: number
    trend: number
    totalTrees: number
    analysisMonths: number
  }
  products: {
    juiceBottlesAnnual: number
    juicePrice: number
    revenuePerOz: number
  }
  projections: {
    annual: { conservative: number; realistic: number; optimistic: number }
    revenue: { conservative: number; realistic: number; optimistic: number }
    costs: number
    costBreakdown: {
      operational: number
      labor: number
      materials: number
      equipment: number
      overhead: number
      processing: number
    }
    profit: { conservative: number; realistic: number; optimistic: number }
    roi: { conservative: number; realistic: number; optimistic: number }
  }
  analysis: {
    breakEvenPoint: number
    viabilityScore: number
    seasonalityFactor: number
    consistency: number
    yieldPerTree: number
    capacityUtilization: number
    potentialProduction: number
    performanceLevel: string
  }
  benchmarks: {
    liquidYieldPerTree: { low: number; average: number; high: number }
    juicePrice: { low: number; average: number; high: number }
    profitMargin: { low: number; average: number; high: number }
  }
  recommendations: string[]
  chartData: {
    monthlyProduction: Array<{ month: string; actual: number | null; projected: number }>
    scenarioComparison: Array<{ scenario: string; productionOz: number; revenue: number; profit: number }>
  }
}

async function fetchViabilityAnalysis(params: {
  locationId?: string
  months: number
  juicePrice: number
  operationalCost: number
  laborCost: number
  materialsCost: number
  equipmentCost: number
  overheadCost: number
  processingCost: number
}): Promise<ViabilityData> {
  const searchParams = new URLSearchParams({
    months: params.months.toString(),
    juicePrice: params.juicePrice.toString(),
    operationalCost: params.operationalCost.toString(),
    laborCost: params.laborCost.toString(),
    materialsCost: params.materialsCost.toString(),
    equipmentCost: params.equipmentCost.toString(),
    overheadCost: params.overheadCost.toString(),
    processingCost: params.processingCost.toString(),
    ...(params.locationId && { locationId: params.locationId })
  })

  const response = await fetch(`/api/viability/analysis?${searchParams}`)
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || 'Failed to fetch viability analysis')
  }
  return response.json()
}

async function fetchLocations() {
  const response = await fetch('/api/locations')
  if (!response.ok) throw new Error('Failed to fetch locations')
  return response.json()
}

export default function ViabilityPage() {
  const [analysisMonths, setAnalysisMonths] = useState(12)
  const [juicePrice, setJuicePrice] = useState(12.00)
  const [operationalCost, setOperationalCost] = useState(2.00)
  const [laborCost, setLaborCost] = useState(0)
  const [materialsCost, setMaterialsCost] = useState(0)
  const [processingCost, setProcessingCost] = useState(0)
  const [equipmentCost, setEquipmentCost] = useState(0)
  const [overheadCost, setOverheadCost] = useState(0)
  const [selectedLocation, setSelectedLocation] = useState<string>('all')

  const { data: locationsData } = useQuery({
    queryKey: ['locations'],
    queryFn: fetchLocations,
  })

  const { data: viabilityData, isLoading, error, refetch } = useQuery({
    queryKey: ['viability', selectedLocation, analysisMonths, juicePrice, operationalCost, laborCost, materialsCost, processingCost, equipmentCost, overheadCost],
    queryFn: () => fetchViabilityAnalysis({
      locationId: selectedLocation === 'all' ? undefined : selectedLocation,
      months: analysisMonths,
      juicePrice,
      operationalCost,
      laborCost,
      materialsCost,
      processingCost,
      equipmentCost,
      overheadCost
    }),
    retry: 0,
    enabled: true,
  })

  const locations = locationsData?.locations || []
  console.log(viabilityData)
  const getViabilityColor = (score: number) => {
    if (score >= 70) return 'text-green-600'
    if (score >= 50) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getViabilityLabel = (score: number) => {
    if (score >= 70) return 'High Viability'
    if (score >= 50) return 'Moderate Viability'
    return 'Limited Viability'
  }

  const isInsufficientDataError = error instanceof Error &&
    error.message.includes('6 harvest records')

  if (error && !isInsufficientDataError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Commercial Viability Analysis</h1>
          <p className="text-gray-600 dark:text-gray-300">
            Analyze your lilikoi production for commercial farming potential
          </p>
        </div>
        <Card>
          <CardContent className="text-center py-12">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Analysis Error</h3>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              {error instanceof Error ? error.message : 'Unable to calculate viability analysis'}
            </p>
            <Button onClick={() => refetch()}>
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Commercial Viability Analysis</h1>
        <p className="text-gray-600 dark:text-gray-300">
          Analyze your lilikoi production for commercial farming potential
        </p>
      </div>
      

      {
        isInsufficientDataError ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center max-w-2xl mx-auto">
              <Calculator className="h-16 w-16 text-green-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-3">Keep Tracking Your Harvests!</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                {error instanceof Error ? error.message : 'Need more harvest data for analysis'}
              </p>
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6 mt-6">
                <h4 className="font-semibold text-green-800 dark:text-green-300 mb-2">Requirements for Analysis:</h4>
                <ul className="text-left text-sm text-gray-700 dark:text-gray-300 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-green-600 mt-0.5">✓</span>
                    <span>At least <strong>6 harvest records</strong> in the last 2 years</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-600 mt-0.5">✓</span>
                    <span>Location information with tree counts</span>
                  </li>
                </ul>
              </div>
              <div className="mt-6">
                <Link href="/harvest/new">
                  <Button size="lg">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Harvest Entry
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card>
          <CardHeader>
            <CardTitle className="text-lg">Analysis Parameters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="location">Location Filter</Label>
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

            <div>
              <Label htmlFor="months">Analysis Period (Months)</Label>
              <Select value={analysisMonths.toString()} onValueChange={(value) => setAnalysisMonths(parseInt(value))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="6">6 Months</SelectItem>
                  <SelectItem value="12">12 Months</SelectItem>
                  <SelectItem value="18">18 Months</SelectItem>
                  <SelectItem value="24">24 Months</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="juicePrice">Juice Price ($/16oz bottle)</Label>
              <Input
                id="juicePrice"
                type="number"
                step="0.50"
                min="1"
                max="30"
                value={juicePrice}
                onChange={(e) => setJuicePrice(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div>
              <Label htmlFor="operationalCost">Monthly Cost per Tree ($)</Label>
              <Input
                id="operationalCost"
                type="number"
                step="0.25"
                min="0"
                max="20"
                value={operationalCost}
                onChange={(e) => setOperationalCost(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div>
              <Label htmlFor="processingCost">Monthly Processing Cost ($)</Label>
              <Input
                id="processingCost"
                type="number"
                step="50"
                min="0"
                value={processingCost}
                onChange={(e) => setProcessingCost(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div>
              <Label htmlFor="laborCost">Monthly Labor Cost ($)</Label>
              <Input
                id="laborCost"
                type="number"
                step="50"
                min="0"
                value={laborCost}
                onChange={(e) => setLaborCost(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div>
              <Label htmlFor="materialsCost">Monthly Materials Cost ($)</Label>
              <Input
                id="materialsCost"
                type="number"
                step="25"
                min="0"
                value={materialsCost}
                onChange={(e) => setMaterialsCost(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div>
              <Label htmlFor="equipmentCost">Annual Equipment Cost ($)</Label>
              <Input
                id="equipmentCost"
                type="number"
                step="100"
                min="0"
                value={equipmentCost}
                onChange={(e) => setEquipmentCost(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div>
              <Label htmlFor="overheadCost">Monthly Overhead ($)</Label>
              <Input
                id="overheadCost"
                type="number"
                step="25"
                min="0"
                value={overheadCost}
                onChange={(e) => setOverheadCost(parseFloat(e.target.value) || 0)}
              />
            </div>
          </CardContent>
        </Card>
                  
        {isLoading ? (
          <div className="col-span-2">
            <Card>
              <CardContent className="p-8">
                <div className="animate-pulse space-y-4">
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-20 bg-gray-200 rounded"></div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : viabilityData ? (
          <div className="col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Viability Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className={`text-4xl font-bold mb-2 ${getViabilityColor(viabilityData.analysis.viabilityScore)}`}>
                    {viabilityData.analysis.viabilityScore}/100
                  </div>
                  <p className={`text-lg font-semibold ${getViabilityColor(viabilityData.analysis.viabilityScore)}`}>
                    {getViabilityLabel(viabilityData.analysis.viabilityScore)}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Break-even Point:</span>
                      <span className="ml-2 font-semibold">
                        {viabilityData.analysis.breakEvenPoint.toFixed(0)} oz/year
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Current Annual Rate:</span>
                      <span className="ml-2 font-semibold">
                        {((viabilityData.currentMetrics.totalLiquidOz / viabilityData.currentMetrics.analysisMonths) * 12).toFixed(0)} oz/year
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Product Output (Annual)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-gray-600">Juice Bottles:</span>
                    <div className="text-xl font-bold text-green-600">
                      {viabilityData.products.juiceBottlesAnnual} bottles/year
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      16oz @ ${viabilityData.products.juicePrice.toFixed(2)}/bottle
                    </div>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Revenue per oz:</span>
                    <div className="text-xl font-bold text-blue-600">
                      ${viabilityData.products.revenuePerOz.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Liquid juice extracted
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Performance Metrics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-gray-600">Liquid Yield per Tree:</span>
                    <div className="text-xl font-bold text-green-600">
                      {viabilityData.analysis.yieldPerTree.toFixed(0)} oz/year
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {viabilityData.analysis.performanceLevel}
                    </div>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Capacity Utilization:</span>
                    <div className="text-xl font-bold text-blue-600">
                      {viabilityData.analysis.capacityUtilization.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {viabilityData.analysis.potentialProduction.toFixed(0)} oz potential
                    </div>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Industry Average:</span>
                    <div className="text-lg font-semibold">
                      {viabilityData.benchmarks.liquidYieldPerTree.average} oz/tree/year
                    </div>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Consistency Score:</span>
                    <div className="text-lg font-semibold">
                      {(viabilityData.analysis.consistency * 100).toFixed(0)}%
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Conservative</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-lg font-bold text-gray-700">
                      ${viabilityData.projections.profit.conservative.toFixed(0)}
                    </div>
                    <div className="text-xs text-gray-600">
                      {viabilityData.projections.annual.conservative.toFixed(0)} oz/year
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Realistic</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-lg font-bold text-green-600">
                      ${viabilityData.projections.profit.realistic.toFixed(0)}
                    </div>
                    <div className="text-xs text-gray-600">
                      {viabilityData.projections.annual.realistic.toFixed(0)} oz/year
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Optimistic</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-lg font-bold text-blue-600">
                      ${viabilityData.projections.profit.optimistic.toFixed(0)}
                    </div>
                    <div className="text-xs text-gray-600">
                      {viabilityData.projections.annual.optimistic.toFixed(0)} oz/year
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : null}
        </div>
      )}

      {viabilityData && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Revenue Projections</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={viabilityData.chartData.scenarioComparison}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="scenario" />
                      <YAxis />
                      <Tooltip formatter={(value: number) => [`$${value.toFixed(0)}`, 'Annual Profit']} />
                      <Bar dataKey="profit" fill="#059669" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Production Trends</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={viabilityData.chartData.monthlyProduction}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip formatter={(value: number) => [`${value.toFixed(0)} oz`, 'Liquid Production']} />
                      <Line type="monotone" dataKey="actual" stroke="#059669" strokeWidth={2} />
                      <Line type="monotone" dataKey="projected" stroke="#dc2626" strokeDasharray="5 5" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {viabilityData.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-green-600 rounded-full mt-2 flex-shrink-0"></div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{rec}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
    </div>
  )
}