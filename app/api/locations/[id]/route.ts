import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/database'
import { z } from 'zod'

const updateLocationSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  treeCount: z.number().min(1).max(10000).optional(),
  description: z.string().max(500).optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const location = await db.location.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
      include: {
        _count: {
          select: {
            harvests: true,
            weatherData: true,
          }
        }
      }
    })

    if (!location) {
      return NextResponse.json(
        { error: 'Location not found' },
        { status: 404 }
      )
    }

    // Get harvest statistics
    const stats = await db.harvest.aggregate({
      where: { locationId: location.id },
      _sum: { weight: true },
      _avg: { weight: true },
    })

    return NextResponse.json({
      location: {
        ...location,
        totalHarvest: stats._sum.weight || 0,
        averageHarvest: stats._avg.weight || 0,
        harvestCount: location._count.harvests,
        weatherDataCount: location._count.weatherData,
      }
    })
  } catch (error) {
    console.error('Error fetching location:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const data = updateLocationSchema.parse(body)

    // Verify location exists and belongs to user
    const existingLocation = await db.location.findFirst({
      where: {
        id,
        userId: session.user.id,
      }
    })

    if (!existingLocation) {
      return NextResponse.json(
        { error: 'Location not found' },
        { status: 404 }
      )
    }

    const location = await db.location.update({
      where: { id },
      data,
    })

    return NextResponse.json({ location })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error updating location:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Verify location exists and belongs to user
    const location = await db.location.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
      include: {
        _count: {
          select: {
            harvests: true,
            weatherData: true,
          }
        }
      }
    })

    if (!location) {
      return NextResponse.json(
        { error: 'Location not found' },
        { status: 404 }
      )
    }

    // Check if location has associated data
    const hasData = location._count.harvests > 0 || location._count.weatherData > 0

    if (hasData) {
      // Optional: You can prevent deletion if there's data
      // Uncomment the following to prevent deletion:
      // return NextResponse.json(
      //   {
      //     error: 'Cannot delete location with existing harvest or weather data',
      //     details: {
      //       harvests: location._count.harvests,
      //       weatherData: location._count.weatherData,
      //     }
      //   },
      //   { status: 400 }
      // )

      // If allowing deletion, delete related data first
      await db.$transaction([
        db.harvest.deleteMany({
          where: { locationId: id }
        }),
        db.weatherData.deleteMany({
          where: { locationId: id }
        }),
        db.location.delete({
          where: { id }
        })
      ])
    } else {
      // No related data, safe to delete directly
      await db.location.delete({
        where: { id }
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Location deleted successfully',
      deletedData: {
        harvests: location._count.harvests,
        weatherData: location._count.weatherData,
      }
    })
  } catch (error) {
    console.error('Error deleting location:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
