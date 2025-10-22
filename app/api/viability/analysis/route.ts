import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/database'
import { subMonths, differenceInMonths } from 'date-fns'
import * as stats from 'simple-statistics'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get('locationId')
    const analysisMonths = parseInt(searchParams.get('months') || '12')

    // Juice product pricing
    const juicePrice = parseFloat(searchParams.get('juicePrice') || '12.00') // $/bottle (16 oz)
    const bottleSize = 16 // oz per bottle

    // Costs
    const operationalCost = parseFloat(searchParams.get('operationalCost') || '2.00')
    const laborCost = parseFloat(searchParams.get('laborCost') || '0')
    const materialsCost = parseFloat(searchParams.get('materialsCost') || '0')
    const equipmentCost = parseFloat(searchParams.get('equipmentCost') || '0')
    const overheadCost = parseFloat(searchParams.get('overheadCost') || '0')
    const processingCost = parseFloat(searchParams.get('processingCost') || '0') // Monthly processing costs

    const startDate = subMonths(new Date(), analysisMonths)
    const twoYearsAgo = subMonths(new Date(), 24)

    const where: any = {
      userId: session.user.id,
      date: { gte: startDate }
    }

    if (locationId) {
      where.locationId = locationId
    }

    const [harvests, locations] = await Promise.all([
      db.harvest.findMany({
        where,
        include: {
          location: {
            select: {
              id: true,
              name: true,
              treeCount: true,
            }
          }
        },
        orderBy: { date: 'asc' }
      }),
      db.location.findMany({
        where: { userId: session.user.id },
        select: {
          id: true,
          name: true,
          treeCount: true,
        }
      })
    ])
    console.log(harvests)
    // Check for minimum data requirement: 6 records in last 2 years
    const harvestsInTwoYears = await db.harvest.count({
      where: {
        userId: session.user.id,
        date: { gte: twoYearsAgo },
        ...(locationId && { locationId })
      }
    })

    if (harvestsInTwoYears < 6) {
      return NextResponse.json({
        error: 'Insufficient data',
        message: 'Need at least 6 harvest records in the last 2 years for reliable viability analysis. Continue tracking your harvests to unlock this feature.'
      }, { status: 400 })
    }

    const totalTrees = locationId
      ? locations.find(l => l.id === locationId)?.treeCount || 0
      : locations.reduce((sum, l) => sum + l.treeCount, 0)

    // Calculate based on liquid volume (oz of juice already extracted)
    const totalLiquidOz = harvests.reduce((sum, h) => sum + (h.liquidVolumeOz || 0), 0)
    const averageLiquidPerHarvest = totalLiquidOz / harvests.length
    const analysisMonthsActual = differenceInMonths(new Date(), harvests[0].date) || analysisMonths

    // Monthly data tracks liquid volume in oz
    const monthlyData = harvests.reduce((acc, harvest) => {
      const monthKey = harvest.date.toISOString().substring(0, 7)
      acc[monthKey] = (acc[monthKey] || 0) + (harvest.liquidVolumeOz || 0)
      return acc
    }, {} as Record<string, number>)

    const monthlyVolumes = Object.values(monthlyData)
    const monthlyAverage = stats.mean(monthlyVolumes)
    const monthlyStdDev = monthlyVolumes.length > 1 ? stats.standardDeviation(monthlyVolumes) : 0

    const trend = calculateTrend(monthlyData, harvests[0].date)
    const seasonalityFactor = calculateSeasonality(monthlyData)

    // Projections in oz of liquid per month
    const projections = {
      conservative: monthlyAverage - (monthlyStdDev * 0.5),
      realistic: monthlyAverage + (trend * 0.5),
      optimistic: monthlyAverage + monthlyStdDev + trend
    }

    // Annual projections in oz of liquid
    const annualProjections = {
      conservative: Math.max(0, projections.conservative * 12),
      realistic: Math.max(0, projections.realistic * 12),
      optimistic: Math.max(0, projections.optimistic * 12)
    }

    // Calculate revenue from liquid volume (already extracted juice in oz)
    const calculateJuiceRevenue = (liquidVolumeOz: number): number => {
      // liquidVolumeOz is already the extracted juice in ounces
      const juiceBottles = liquidVolumeOz / bottleSize
      const juiceRevenue = juiceBottles * juicePrice

      return juiceRevenue
    }

    const revenueProjections = {
      conservative: calculateJuiceRevenue(annualProjections.conservative),
      realistic: calculateJuiceRevenue(annualProjections.realistic),
      optimistic: calculateJuiceRevenue(annualProjections.optimistic)
    }

    // Comprehensive cost calculation
    const annualCosts = {
      operational: totalTrees * operationalCost * 12,
      labor: laborCost * 12,
      materials: materialsCost * 12,
      equipment: equipmentCost,
      overhead: overheadCost * 12,
      processing: processingCost * 12 // Juice extraction and freeze-drying costs
    }

    const totalAnnualCosts = Object.values(annualCosts).reduce((sum, cost) => sum + cost, 0)

    const profitProjections = {
      conservative: revenueProjections.conservative - totalAnnualCosts,
      realistic: revenueProjections.realistic - totalAnnualCosts,
      optimistic: revenueProjections.optimistic - totalAnnualCosts
    }

    const roiProjections = {
      conservative: totalAnnualCosts > 0 ? (profitProjections.conservative / totalAnnualCosts) * 100 : 0,
      realistic: totalAnnualCosts > 0 ? (profitProjections.realistic / totalAnnualCosts) * 100 : 0,
      optimistic: totalAnnualCosts > 0 ? (profitProjections.optimistic / totalAnnualCosts) * 100 : 0
    }

    // Break-even calculation - reverse calculate liquid volume needed from revenue requirement
    const breakEvenRevenue = totalAnnualCosts
    // Revenue per oz of liquid (using realistic scenario)
    const revenuePerOz = annualProjections.realistic > 0
      ? revenueProjections.realistic / annualProjections.realistic
      : juicePrice / bottleSize // revenue from 1 oz of liquid
    const breakEvenPoint = breakEvenRevenue / revenuePerOz // oz of liquid needed to break even
    const currentAnnualProduction = (totalLiquidOz / analysisMonthsActual) * 12 // oz per year

    // Industry benchmarks for passion fruit juice production (in oz of liquid per tree per year)
    // Typical passion fruit yields ~20-50 lbs fruit/tree, with ~35% juice yield = ~112-280 oz liquid/tree
    const benchmarks = {
      liquidYieldPerTree: { low: 112, average: 196, high: 280 },  // oz liquid per tree per year
      juicePrice: { low: 8, average: 12, high: 18 },  // $ per 16oz bottle
      profitMargin: { low: 0.20, average: 0.40, high: 0.60 }  // Profit margins for juice products
    }

    // Production capacity analysis (in oz of liquid)
    const potentialProduction = totalTrees * benchmarks.liquidYieldPerTree.average
    const currentYieldPerTree = totalTrees > 0 ? currentAnnualProduction / totalTrees : 0
    const capacityUtilization = potentialProduction > 0 ? (currentAnnualProduction / potentialProduction) * 100 : 0

    // Compare current performance to benchmarks
    const performanceVsBenchmark = {
      yieldPerTree: currentYieldPerTree,
      vsLow: currentYieldPerTree >= benchmarks.liquidYieldPerTree.low,
      vsAverage: currentYieldPerTree >= benchmarks.liquidYieldPerTree.average,
      vsHigh: currentYieldPerTree >= benchmarks.liquidYieldPerTree.high,
      percentileEstimate: currentYieldPerTree < benchmarks.liquidYieldPerTree.low ? 'Below Industry Average' :
                          currentYieldPerTree < benchmarks.liquidYieldPerTree.average ? 'Low-Average Performance' :
                          currentYieldPerTree < benchmarks.liquidYieldPerTree.high ? 'Above Average Performance' :
                          'High Performance'
    }

    const viabilityScore = calculateViabilityScore({
      currentProduction: currentAnnualProduction,
      breakEvenProduction: breakEvenPoint,
      roi: roiProjections.realistic,
      trend,
      consistency: monthlyStdDev / monthlyAverage
    })

    const recommendations = generateRecommendations({
      viabilityScore,
      currentProduction: currentAnnualProduction,
      breakEvenProduction: breakEvenPoint,
      trend,
      profitMargin: profitProjections.realistic / revenueProjections.realistic
    })

    // Calculate product outputs for realistic scenario
    const juiceBottlesAnnual = annualProjections.realistic / bottleSize

    return NextResponse.json({
      currentMetrics: {
        totalHarvests: harvests.length,
        totalLiquidOz,
        averagePerHarvest: averageLiquidPerHarvest,
        monthlyAverage,
        trend: trend * 12, // oz per year trend
        totalTrees,
        analysisMonths: analysisMonthsActual
      },
      products: {
        juiceBottlesAnnual: Math.round(juiceBottlesAnnual),
        juicePrice,
        revenuePerOz: revenuePerOz
      },
      projections: {
        annual: annualProjections,
        revenue: revenueProjections,
        costs: totalAnnualCosts,
        costBreakdown: annualCosts,
        profit: profitProjections,
        roi: roiProjections
      },
      analysis: {
        breakEvenPoint,
        viabilityScore,
        seasonalityFactor,
        consistency: 1 - (monthlyStdDev / monthlyAverage),
        yieldPerTree: currentYieldPerTree,
        capacityUtilization,
        potentialProduction,
        performanceLevel: performanceVsBenchmark.percentileEstimate
      },
      benchmarks,
      recommendations,
      chartData: {
        monthlyProduction: generateProductionChart(monthlyData, projections.realistic, trend),
        scenarioComparison: [
          { scenario: 'Conservative', productionOz: annualProjections.conservative, revenue: revenueProjections.conservative, profit: profitProjections.conservative },
          { scenario: 'Realistic', productionOz: annualProjections.realistic, revenue: revenueProjections.realistic, profit: profitProjections.realistic },
          { scenario: 'Optimistic', productionOz: annualProjections.optimistic, revenue: revenueProjections.optimistic, profit: profitProjections.optimistic }
        ]
      }
    })
  } catch (error) {
    console.error('Error calculating viability:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function calculateTrend(monthlyData: Record<string, number>, startDate: Date): number {
  if (Object.keys(monthlyData).length < 2) return 0

  try {
    // Sort months chronologically
    const sortedMonths = Object.keys(monthlyData).sort()
    const startTime = new Date(sortedMonths[0]).getTime()

    // Create data points with actual time distances (in months)
    const dataPoints = sortedMonths.map(month => {
      const monthDate = new Date(month)
      const monthsFromStart = differenceInMonths(monthDate, new Date(sortedMonths[0]))
      return [monthsFromStart, monthlyData[month]]
    })

    const regression = stats.linearRegression(dataPoints)
    return regression.m // Returns oz of liquid per month change
  } catch {
    return 0
  }
}

function calculateSeasonality(monthlyData: Record<string, number>): number {
  const values = Object.values(monthlyData)
  if (values.length < 6) return 1
  
  const mean = stats.mean(values)
  const variance = stats.variance(values)
  
  return variance > 0 ? Math.sqrt(variance) / mean : 0
}

function calculateViabilityScore(params: {
  currentProduction: number
  breakEvenProduction: number
  roi: number
  trend: number
  consistency: number
}): number {
  let score = 50

  if (params.currentProduction > params.breakEvenProduction) {
    score += 25
  } else {
    score -= 15
  }

  if (params.roi > 20) score += 20
  else if (params.roi > 10) score += 10
  else if (params.roi < 0) score -= 20

  if (params.trend > 0) score += 15
  else if (params.trend < -0.1) score -= 10

  if (params.consistency > 0.7) score += 10
  else if (params.consistency < 0.3) score -= 10

  return Math.max(0, Math.min(100, score))
}

function generateRecommendations(params: {
  viabilityScore: number
  currentProduction: number
  breakEvenProduction: number
  trend: number
  profitMargin: number
}): string[] {
  const recommendations: string[] = []

  if (params.viabilityScore >= 70) {
    recommendations.push("Strong commercial viability for juice production - consider expanding sales channels")
    recommendations.push("Current juice production levels support sustainable business operations")
  } else if (params.viabilityScore >= 50) {
    recommendations.push("Moderate viability - monitor trends closely and optimize juice extraction efficiency")
    recommendations.push("Consider improving fruit quality or extraction methods to increase juice yield")
  } else {
    recommendations.push("Limited commercial viability - focus on improving juice extraction and fruit production")
    recommendations.push("Consider starting small-scale and building market presence before expanding")
  }

  if (params.currentProduction < params.breakEvenProduction) {
    const deficit = params.breakEvenProduction - params.currentProduction
    const deficitBottles = (deficit / 16).toFixed(0)
    recommendations.push(`Need to increase juice production by ${deficit.toFixed(0)} oz (${deficitBottles} bottles) annually to break even`)
  }

  if (params.trend > 0) {
    recommendations.push("Positive growth trend - maintain current practices and explore direct-to-consumer sales channels")
  } else if (params.trend < -5) {
    recommendations.push("Declining trend detected - investigate causes and consider improving tree health or extraction methods")
  }

  if (params.profitMargin < 0.2) {
    recommendations.push("Low profit margins - explore premium packaging, farmers markets, or reduce processing costs")
  } else if (params.profitMargin > 0.5) {
    recommendations.push("Excellent profit margins for juice products - well-positioned for sustainable growth")
    recommendations.push("Consider investing in marketing and building brand recognition for premium pricing")
  }

  return recommendations
}

function generateProductionChart(
  monthlyData: Record<string, number>,
  baselineProduction: number,
  trend: number
): Array<{ month: string; actual: number | null; projected: number }> {
  const sortedMonths = Object.keys(monthlyData).sort()
  const chartData: Array<{ month: string; actual: number | null; projected: number }> = []

  // Add historical data
  sortedMonths.forEach(month => {
    chartData.push({
      month: formatMonthLabel(month),
      actual: monthlyData[month],
      projected: baselineProduction
    })
  })

  // Add 6 months of future projections
  const lastMonth = new Date(sortedMonths[sortedMonths.length - 1])
  for (let i = 1; i <= 6; i++) {
    const futureMonth = new Date(lastMonth.getFullYear(), lastMonth.getMonth() + i, 1)
    const monthKey = futureMonth.toISOString().substring(0, 7)
    const projectedValue = Math.max(0, baselineProduction + (trend * i))

    chartData.push({
      month: formatMonthLabel(monthKey),
      actual: null,
      projected: projectedValue
    })
  }

  return chartData
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-')
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${monthNames[parseInt(month) - 1]} ${year.substring(2)}`
}