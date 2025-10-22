"use client"

import { useState, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Plus, Search, Filter, Download } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { Harvest, Location } from "@/lib/types"
import { HarvestDataTable } from "@/components/tables/harvest-data-table"
import { harvestColumns } from "@/components/tables/harvest-columns"

async function fetchHarvests(params: URLSearchParams): Promise<{
  harvests: (Harvest & { location: Location })[]
  pagination: any
}> {
  const response = await fetch(`/api/harvests?${params}`)
  if (!response.ok) throw new Error('Failed to fetch harvests')
  return response.json()
}

async function fetchLocations(): Promise<{ locations: Location[] }> {
  const response = await fetch('/api/locations')
  if (!response.ok) throw new Error('Failed to fetch locations')
  return response.json()
}

export default function HarvestPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedLocation, setSelectedLocation] = useState<string>('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageLimit, setPageLimit] = useState(6)
  const [sortBy, setSortBy] = useState<string>('date')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const searchParams = new URLSearchParams({
    page: currentPage.toString(),
    limit: pageLimit.toString(),
    sortBy,
    sortOrder,
    ...(searchTerm && { search: searchTerm }),
    ...(selectedLocation && { locationId: selectedLocation }),
  })

  const { data: harvestData, isLoading, error } = useQuery({
    queryKey: ['harvests', searchParams.toString()],
    queryFn: () => fetchHarvests(searchParams),
    retry: 1,
  })

  const { data: locationsData } = useQuery({
    queryKey: ['locations'],
    queryFn: fetchLocations,
    retry: 1,
  })

  const locations = locationsData?.locations || []
  const harvests = harvestData?.harvests || []
  const pagination = harvestData?.pagination

  const handleExport = async () => {
    try {
      const response = await fetch(`/api/harvests/export?${searchParams}`)
      if (!response.ok) throw new Error('Export failed')
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `harvest-data-${format(new Date(), 'yyyy-MM-dd')}.csv`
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
          <h1 className="text-2xl font-bold mb-4">Error Loading Harvests</h1>
          <p className="text-red-600">Failed to load harvest data. Please try again.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Harvest Management</h1>
          <p className="text-gray-600">Track and manage your lilikoi harvests</p>
        </div>
        <div className="flex gap-3 mt-4 md:mt-0">
          <Button onClick={handleExport} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Link href="/harvest/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Harvest
            </Button>
          </Link>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search harvests by notes or location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="md:w-48">
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-input bg-background"
              >
                <option value="">All Locations</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {harvests.length === 0 && !isLoading ? (
        <Card>
          <CardContent className="text-center py-12">
            <h3 className="text-lg font-semibold mb-2">No harvests found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || selectedLocation
                ? "Try adjusting your search filters"
                : "Start by recording your first harvest"}
            </p>
            <Link href="/harvest/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add First Harvest
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <HarvestDataTable
          columns={harvestColumns}
          data={harvests}
          pagination={pagination}
          onPageChange={setCurrentPage}
          onSortChange={(newSortBy, newSortOrder) => {
            setSortBy(newSortBy)
            setSortOrder(newSortOrder)
          }}
          onLimitChange={(newLimit) => {
            setPageLimit(newLimit)
            setCurrentPage(1) // Reset to first page when changing limit
          }}
          isLoading={isLoading}
        />
      )}
    </div>
  )
}