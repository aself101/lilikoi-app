import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/database'
import { subDays, subWeeks, subMonths, startOfWeek, startOfMonth, format } from 'date-fns'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || '30days'
    const locationId = searchParams.get('locationId')

    const now = new Date()
    let startDate: Date | null = null

    switch (period) {
      case '7days':
        startDate = subDays(now, 7)
        break
      case '30days':
        startDate = subDays(now, 30)
        break
      case '3months':
        startDate = subMonths(now, 3)
        break
      case '6months':
        startDate = subMonths(now, 6)
        break
      case '1year':
        startDate = subMonths(now, 12)
        break
      case '24months':
        startDate = subMonths(now, 24)
        break
      case 'alltime':
        startDate = null // No date filter for all time
        break
      default:
        startDate = subDays(now, 30)
    }

    const where: any = {
      userId: session.user.id
    }

    // Only add date filter if startDate is not null (not all-time)
    if (startDate !== null) {
      where.date = { gte: startDate }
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

    const totalHarvest = harvests.reduce((sum, h) => sum + (h.weight || 0), 0)
    const totalSmallFruit = harvests.reduce((sum, h) => sum + h.smallCount, 0)
    const totalLargeFruit = harvests.reduce((sum, h) => sum + h.largeCount, 0)
    const totalFruitCount = totalSmallFruit + totalLargeFruit
    const totalLiquidOz = harvests.reduce((sum, h) => sum + h.liquidVolumeOz, 0)
    const totalTrees = locations.reduce((sum, l) => sum + l.treeCount, 0)
    const averagePerTree = totalTrees > 0 ? totalHarvest / totalTrees : 0
    const averageFruitPerTree = totalTrees > 0 ? totalFruitCount / totalTrees : 0
    const averageLiquidPerTree = totalTrees > 0 ? totalLiquidOz / totalTrees : 0
    const harvestCount = harvests.length

    // Calculate previous period for growth rate comparison
    let previousPeriod: { start: Date; end: Date } | null = null

    if (startDate !== null) {
      switch (period) {
        case '7days':
          previousPeriod = { start: subDays(startDate, 7), end: startDate }
          break
        case '30days':
          previousPeriod = { start: subDays(startDate, 30), end: startDate }
          break
        case '3months':
          previousPeriod = { start: subMonths(startDate, 3), end: startDate }
          break
        case '6months':
          previousPeriod = { start: subMonths(startDate, 6), end: startDate }
          break
        case '1year':
          previousPeriod = { start: subMonths(startDate, 12), end: startDate }
          break
        case '24months':
          previousPeriod = { start: subMonths(startDate, 24), end: startDate }
          break
      }
    }

    // Fetch previous period data only if we have a previous period (not all-time)
    let growthRate = 0
    let fruitGrowthRate = 0
    let liquidGrowthRate = 0

    if (previousPeriod !== null) {
      const previousHarvests = await db.harvest.findMany({
        where: {
          userId: session.user.id,
          ...(locationId && { locationId }),
          date: {
            gte: previousPeriod.start,
            lt: previousPeriod.end
          }
        }
      })

      const previousTotal = previousHarvests.reduce((sum, h) => sum + (h.weight || 0), 0)
      const previousFruitCount = previousHarvests.reduce((sum, h) => sum + h.smallCount + h.largeCount, 0)
      const previousLiquidOz = previousHarvests.reduce((sum, h) => sum + h.liquidVolumeOz, 0)

      growthRate = previousTotal > 0 ? ((totalHarvest - previousTotal) / previousTotal) * 100 : 0
      fruitGrowthRate = previousFruitCount > 0 ? ((totalFruitCount - previousFruitCount) / previousFruitCount) * 100 : 0
      liquidGrowthRate = previousLiquidOz > 0 ? ((totalLiquidOz - previousLiquidOz) / previousLiquidOz) * 100 : 0
    }

    const trendData = harvests.reduce((acc, harvest) => {
      let key: string

      // Determine grouping based on period
      if (period === '7days' || period === '30days') {
        // Daily grouping for short periods
        key = format(harvest.date, 'MMM dd')
      } else if (period === '3months') {
        // Weekly grouping for 3 months
        key = format(startOfWeek(harvest.date), 'MMM dd')
      } else if (period === '6months' || period === '1year') {
        // Monthly grouping for medium periods
        key = format(startOfMonth(harvest.date), 'MMM yyyy')
      } else if (period === '24months' || period === 'alltime') {
        // Monthly grouping for long periods
        key = format(startOfMonth(harvest.date), 'MMM yyyy')
      } else {
        // Default to monthly
        key = format(startOfMonth(harvest.date), 'MMM yyyy')
      }

      const existing = acc.find(item => item.date === key)
      if (existing) {
        existing.weight += (harvest.weight || 0)
        existing.count += 1
        existing.fruitCount += harvest.smallCount + harvest.largeCount
        existing.liquidOz += harvest.liquidVolumeOz
        existing.smallCount += harvest.smallCount
        existing.largeCount += harvest.largeCount
      } else {
        acc.push({
          date: key,
          weight: harvest.weight || 0,
          count: 1,
          fruitCount: harvest.smallCount + harvest.largeCount,
          liquidOz: harvest.liquidVolumeOz,
          smallCount: harvest.smallCount,
          largeCount: harvest.largeCount
        })
      }
      return acc
    }, [] as Array<{ date: string; weight: number; count: number; fruitCount: number; liquidOz: number; smallCount: number; largeCount: number }>)

    const locationBreakdown = locations.map(location => {
      const locationHarvests = harvests.filter(h => h.locationId === location.id)
      const totalWeight = locationHarvests.reduce((sum, h) => sum + (h.weight || 0), 0)
      const totalFruits = locationHarvests.reduce((sum, h) => sum + h.smallCount + h.largeCount, 0)
      const totalLiquid = locationHarvests.reduce((sum, h) => sum + h.liquidVolumeOz, 0)
      const avgPerTree = location.treeCount > 0 ? totalWeight / location.treeCount : 0
      const avgFruitPerTree = location.treeCount > 0 ? totalFruits / location.treeCount : 0
      const avgLiquidPerTree = location.treeCount > 0 ? totalLiquid / location.treeCount : 0

      return {
        id: location.id,
        name: location.name,
        treeCount: location.treeCount,
        totalWeight,
        totalFruitCount: totalFruits,
        totalLiquidOz: totalLiquid,
        averagePerTree: avgPerTree,
        averageFruitPerTree: avgFruitPerTree,
        averageLiquidPerTree: avgLiquidPerTree,
        harvestCount: locationHarvests.length
      }
    })

    return NextResponse.json({
      metrics: {
        totalHarvest,
        totalFruitCount,
        totalSmallFruit,
        totalLargeFruit,
        totalLiquidOz,
        averagePerTree,
        averageFruitPerTree,
        averageLiquidPerTree,
        harvestCount,
        growthRate,
        fruitGrowthRate,
        liquidGrowthRate,
        totalTrees,
      },
      trendData,
      locationBreakdown,
      period
    })
  } catch (error) {
    console.error('Error fetching analytics:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}