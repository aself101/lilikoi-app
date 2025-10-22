"use client"

import { useRouter, useParams } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { HarvestEntryForm } from "@/components/forms/harvest-entry-form"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Trash2 } from "lucide-react"
import Link from "next/link"
import { Location, Harvest } from "@/lib/types"
import { format } from "date-fns"
import { toast } from "sonner"
import { useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

async function fetchHarvest(id: string): Promise<{ harvest: Harvest & { location: Location } }> {
  const response = await fetch(`/api/harvests/${id}`)
  if (!response.ok) {
    if (response.status === 404) throw new Error('Harvest not found')
    throw new Error('Failed to fetch harvest')
  }
  return response.json()
}

async function fetchLocations(): Promise<{ locations: Location[] }> {
  const response = await fetch('/api/locations')
  if (!response.ok) throw new Error('Failed to fetch locations')
  return response.json()
}

async function updateHarvest(id: string, data: any): Promise<any> {
  const response = await fetch(`/api/harvests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to update harvest')
  }
  return response.json()
}

async function deleteHarvest(id: string): Promise<void> {
  const response = await fetch(`/api/harvests/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error('Failed to delete harvest')
}

export default function EditHarvestPage() {
  const params = useParams()
  const harvestId = params.id as string
  const router = useRouter()
  const queryClient = useQueryClient()
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  const { data: harvestData, isLoading: harvestLoading, error: harvestError } = useQuery({
    queryKey: ['harvest', harvestId],
    queryFn: () => fetchHarvest(harvestId),
  })

  const { data: locationsData, isLoading: locationsLoading, error: locationsError } = useQuery({
    queryKey: ['locations'],
    queryFn: fetchLocations,
  })

  const updateMutation = useMutation({
    mutationFn: (data: any) => updateHarvest(harvestId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['harvests'] })
      queryClient.invalidateQueries({ queryKey: ['harvest', harvestId] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      toast.success('Harvest updated successfully')
      router.push('/harvest')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update harvest')
    }
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteHarvest(harvestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['harvests'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      toast.success('Harvest deleted successfully')
      router.push('/harvest')
    },
    onError: () => {
      toast.error('Failed to delete harvest')
    }
  })

  const locations = locationsData?.locations || []
  const harvest = harvestData?.harvest

  // Error states
  if (harvestError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Error Loading Harvest</h1>
          <p className="text-red-600 mb-4">
            {harvestError.message === 'Harvest not found'
              ? 'The harvest you are looking for does not exist or you do not have permission to edit it.'
              : 'Failed to load harvest data. Please try again.'}
          </p>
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

  if (locationsError) {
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

  // Loading states
  if (harvestLoading || locationsLoading) {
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

  if (!harvest) {
    return null
  }

  // Prepare initial data for form
  const initialData = {
    locationId: harvest.locationId,
    weight: harvest.weight || undefined,
    date: format(new Date(harvest.date), "yyyy-MM-dd'T'HH:mm"),
    weekEnd: harvest.weekEnd ? format(new Date(harvest.weekEnd), "yyyy-MM-dd'T'HH:mm") : undefined,
    smallCount: harvest.smallCount,
    largeCount: harvest.largeCount,
    liquidVolumeOz: harvest.liquidVolumeOz,
    notes: harvest.notes || "",
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/harvest">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Harvests
          </Button>
        </Link>

        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Harvest
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Harvest</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this harvest record from{" "}
                {format(new Date(harvest.date), "MMM dd, yyyy")}? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteMutation.mutate()}
                className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Edit Harvest</CardTitle>
        </CardHeader>
        <CardContent>
          <HarvestEntryForm
            locations={locations}
            onSubmit={updateMutation.mutateAsync}
            onSuccess={() => router.push('/harvest')}
            initialData={initialData}
            isEditing={true}
          />
        </CardContent>
      </Card>
    </div>
  )
}
