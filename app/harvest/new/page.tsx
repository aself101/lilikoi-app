"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { HarvestEntryForm } from "@/components/forms/harvest-entry-form"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Location } from "@/lib/types"

async function fetchLocations(): Promise<{ locations: Location[] }> {
  const response = await fetch('/api/locations')
  if (!response.ok) throw new Error('Failed to fetch locations')
  return response.json()
}

async function createHarvest(data: any): Promise<any> {
  const response = await fetch('/api/harvests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error('Failed to create harvest')
  return response.json()
}

export default function NewHarvestPage() {
  const router = useRouter()
  const queryClient = useQueryClient()

  const { data: locationsData, isLoading: locationsLoading, error } = useQuery({
    queryKey: ['locations'],
    queryFn: fetchLocations,
  })

  const createMutation = useMutation({
    mutationFn: createHarvest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['harvests'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      router.push('/harvest')
    },
  })

  const locations = locationsData?.locations || []

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Error Loading Data</h1>
          <p className="text-red-600 mb-4">Failed to load locations. Please try again.</p>
          <Link href="/harvest">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Harvests
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  if (locationsLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/harvest">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Harvests
            </Button>
          </Link>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Loading...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (locations.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/harvest">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Harvests
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="text-center py-12">
            <h3 className="text-lg font-semibold mb-2">No Locations Available</h3>
            <p className="text-gray-600 mb-4">
              You need to create at least one location before recording harvests.
            </p>
            <Link href="/locations/new">
              <Button>Create First Location</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href="/harvest">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Harvests
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Record New Harvest</CardTitle>
        </CardHeader>
        <CardContent>
          <HarvestEntryForm
            locations={locations}
            onSubmit={createMutation.mutateAsync}
            onSuccess={() => router.push('/harvest')}
          />
        </CardContent>
      </Card>
    </div>
  )
}