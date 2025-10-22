import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/database'
import { z } from 'zod'

const createLocationSchema = z.object({
  name: z.string().min(1).max(100),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  treeCount: z.number().min(1).max(10000),
  description: z.string().max(500).optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const locations = await db.location.findMany({
      where: { userId: session.user.id },
      include: {
        _count: {
          select: {
            harvests: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    const locationsWithStats = await Promise.all(
      locations.map(async (location) => {
        const stats = await db.harvest.aggregate({
          where: { locationId: location.id },
          _sum: { weight: true },
          _avg: { weight: true },
        })

        return {
          ...location,
          totalHarvest: stats._sum.weight || 0,
          averageHarvest: stats._avg.weight || 0,
          harvestCount: location._count.harvests,
        }
      })
    )

    return NextResponse.json({ locations: locationsWithStats })
  } catch (error) {
    console.error('Error fetching locations:', error)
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

    console.log('Creating location for user:', session.user.id)

    const body = await request.json()
    const data = createLocationSchema.parse(body)

    // Verify user exists
    const user = await db.user.findUnique({
      where: { id: session.user.id }
    })

    if (!user) {
      console.error('User not found in database:', session.user.id)
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const location = await db.location.create({
      data: {
        ...data,
        userId: session.user.id,
      }
    })

    return NextResponse.json({ location })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating location:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}