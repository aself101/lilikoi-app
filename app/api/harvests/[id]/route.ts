import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/database'
import { z } from 'zod'

const updateHarvestSchema = z.object({
  locationId: z.string().optional(),
  weight: z.number().min(0).optional(),
  date: z.string().datetime().optional(),
  weekEnd: z.string().datetime().optional(),
  smallCount: z.number().int().min(0).optional(),
  largeCount: z.number().int().min(0).optional(),
  liquidVolumeOz: z.number().min(0).optional(),
  notes: z.string().optional(),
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

    const harvest = await db.harvest.findFirst({
      where: {
        id,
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

    if (!harvest) {
      return NextResponse.json(
        { error: 'Harvest not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ harvest })
  } catch (error) {
    console.error('Error fetching harvest:', error)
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
    const data = updateHarvestSchema.parse(body)

    // Verify harvest exists and belongs to user
    const existingHarvest = await db.harvest.findFirst({
      where: {
        id,
        userId: session.user.id,
      }
    })

    if (!existingHarvest) {
      return NextResponse.json(
        { error: 'Harvest not found' },
        { status: 404 }
      )
    }

    // If updating location, verify it belongs to user
    if (data.locationId) {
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
    }

    // Validate date is not in future
    if (data.date && new Date(data.date) > new Date()) {
      return NextResponse.json(
        { error: 'Harvest date cannot be in the future' },
        { status: 400 }
      )
    }

    // Build update data object
    const updateData: any = {}
    if (data.locationId !== undefined) updateData.locationId = data.locationId
    if (data.weight !== undefined) updateData.weight = data.weight
    if (data.date !== undefined) updateData.date = new Date(data.date)
    if (data.weekEnd !== undefined) updateData.weekEnd = data.weekEnd ? new Date(data.weekEnd) : null
    if (data.smallCount !== undefined) updateData.smallCount = data.smallCount
    if (data.largeCount !== undefined) updateData.largeCount = data.largeCount
    if (data.liquidVolumeOz !== undefined) updateData.liquidVolumeOz = data.liquidVolumeOz
    if (data.notes !== undefined) updateData.notes = data.notes

    const harvest = await db.harvest.update({
      where: { id },
      data: updateData,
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

    console.error('Error updating harvest:', error)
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

    // Verify harvest exists and belongs to user
    const harvest = await db.harvest.findFirst({
      where: {
        id,
        userId: session.user.id,
      }
    })

    if (!harvest) {
      return NextResponse.json(
        { error: 'Harvest not found' },
        { status: 404 }
      )
    }

    await db.harvest.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: 'Harvest deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting harvest:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
