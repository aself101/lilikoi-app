import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/database'
import { z } from 'zod'

const createHarvestSchema = z.object({
  locationId: z.string(),
  weight: z.number().min(0).optional(),
  date: z.string().datetime(),
  weekEnd: z.string().datetime().optional(),
  smallCount: z.number().int().min(0).default(0),
  largeCount: z.number().int().min(0).default(0),
  liquidVolumeOz: z.number().min(0).default(0),
  notes: z.string().optional(),
})

const harvestQuerySchema = z.object({
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('20'),
  locationId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  search: z.string().optional(),
  sortBy: z.enum(['date', 'location', 'weight', 'totalCount', 'liquidVolumeOz']).optional().default('date'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const query = harvestQuerySchema.parse(Object.fromEntries(searchParams))

    const page = parseInt(query.page)
    const limit = parseInt(query.limit)
    const skip = (page - 1) * limit

    const where: any = {
      userId: session.user.id,
    }

    if (query.locationId) {
      where.locationId = query.locationId
    }

    if (query.startDate || query.endDate) {
      where.date = {}
      if (query.startDate) where.date.gte = new Date(query.startDate)
      if (query.endDate) where.date.lte = new Date(query.endDate)
    }

    if (query.search) {
      where.OR = [
        { notes: { contains: query.search, mode: 'insensitive' } },
        { location: { name: { contains: query.search, mode: 'insensitive' } } }
      ]
    }

    // Build orderBy clause based on sortBy parameter
    let orderBy: any = {}
    switch (query.sortBy) {
      case 'date':
        orderBy = { date: query.sortOrder }
        break
      case 'location':
        orderBy = { location: { name: query.sortOrder } }
        break
      case 'weight':
        orderBy = { weight: query.sortOrder }
        break
      case 'liquidVolumeOz':
        orderBy = { liquidVolumeOz: query.sortOrder }
        break
      case 'totalCount':
        // For totalCount (smallCount + largeCount), we'll sort by smallCount as proxy
        // Note: SQLite doesn't support computed fields in ORDER BY
        orderBy = { smallCount: query.sortOrder }
        break
      default:
        orderBy = { date: 'desc' }
    }

    const [harvests, total] = await Promise.all([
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
        orderBy,
        skip,
        take: limit,
      }),
      db.harvest.count({ where })
    ])

    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      harvests,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      }
    })
  } catch (error) {
    console.error('Error fetching harvests:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const data = createHarvestSchema.parse(body)

    const location = await db.location.findFirst({
      where: {
        id: data.locationId,
        userId: session.user.id,
      }
    })

    if (!location) {
      return NextResponse.json(
        { error: 'Location not found' },
        { status: 404 }
      )
    }

    if (new Date(data.date) > new Date()) {
      return NextResponse.json(
        { error: 'Harvest date cannot be in the future' },
        { status: 400 }
      )
    }

    const harvest = await db.harvest.create({
      data: {
        ...data,
        date: new Date(data.date),
        weekEnd: data.weekEnd ? new Date(data.weekEnd) : null,
        userId: session.user.id,
      },
      include: {
        location: {
          select: {
            id: true,
            name: true,
            treeCount: true,
          }
        }
      }
    })

    return NextResponse.json({ harvest })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating harvest:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}