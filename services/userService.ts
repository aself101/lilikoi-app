// app/api/harvests/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/database'
import { z } from 'zod'

const updateHarvestSchema = z.object({
  locationId: z.string().optional(),
  weight: z.number().min(0.1).max(50).optional(),
  date: z.string().datetime().optional(),
  notes: z.string().optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const harvest = await db.harvest.findFirst({
      where: {
        id: params.id,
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
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const data = updateHarvestSchema.parse(body)

    const existingHarvest = await db.harvest.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      }
    })

    if (!existingHarvest) {
      return NextResponse.json(
        { error: 'Harvest not found' },
        { status: 404 }
      )
    }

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

    if (data.date && new Date(data.date) > new Date()) {
      return NextResponse.json(
        { error: 'Harvest date cannot be in the future' },
        { status: 400 }
      )
    }

    const updateData: any = {}
    if (data.locationId) updateData.locationId = data.locationId
    if (data.weight) updateData.weight = data.weight
    if (data.date) updateData.date = new Date(data.date)
    if (data.notes !== undefined) updateData.notes = data.notes

    const harvest = await db.harvest.update({
      where: { id: params.id },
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
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const existingHarvest = await db.harvest.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      }
    })

    if (!existingHarvest) {
      return NextResponse.json(
        { error: 'Harvest not found' },
        { status: 404 }
      )
    }

    await db.harvest.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'Harvest deleted successfully' })
  } catch (error) {
    console.error('Error deleting harvest:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}