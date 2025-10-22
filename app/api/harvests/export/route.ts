import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/database'
import { format } from 'date-fns'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get('locationId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const where: any = {
      userId: session.user.id,
    }

    if (locationId) {
      where.locationId = locationId
    }

    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date.gte = new Date(startDate)
      if (endDate) where.date.lte = new Date(endDate)
    }

    const harvests = await db.harvest.findMany({
      where,
      include: {
        location: {
          select: {
            name: true,
            treeCount: true,
            latitude: true,
            longitude: true,
          }
        }
      },
      orderBy: { date: 'desc' }
    })

    const csvHeaders = [
      'Date',
      'Location',
      'Weight (lbs)',
      'Notes',
      'Trees at Location',
      'Latitude',
      'Longitude',
      'Created At'
    ]

    const csvRows = harvests.map(harvest => [
      format(harvest.date, 'yyyy-MM-dd'),
      harvest.location.name,
      (harvest.weight || 0).toString(),
      harvest.notes || '',
      harvest.location.treeCount.toString(),
      harvest.location.latitude?.toString() || '',
      harvest.location.longitude?.toString() || '',
      format(harvest.createdAt, 'yyyy-MM-dd HH:mm:ss')
    ])

    const csvContent = [
      csvHeaders.join(','),
      ...csvRows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="harvest-data-${format(new Date(), 'yyyy-MM-dd')}.csv"`,
      },
    })
  } catch (error) {
    console.error('Error exporting harvests:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}