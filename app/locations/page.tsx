"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Plus, MapPin, TreePine, Trash2, Edit } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  latitude?: number
  longitude?: number
  treeCount: number
  description?: string
  totalHarvest: number
  averageHarvest: number
  harvestCount: number
}

async function fetchLocations(): Promise<{ locations: Location[] }> {
  const response = await fetch('/api/locations')
  if (!response.ok) throw new Error('Failed to fetch locations')
  return response.json()
}

async function deleteLocation(id: string): Promise<void> {
  const response = await fetch(`/api/locations/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error('Failed to delete location')
}

export default function LocationsPage() {
  const queryClient = useQueryClient()
  const [locationToDelete, setLocationToDelete] = useState<{ id: string; name: string } | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['locations'],
    queryFn: fetchLocations,
  })

  const deleteMutation = useMutation({
    mutationFn: deleteLocation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['locations'] })
      queryClient.invalidateQueries({ queryKey: ['harvests'] })
      toast.success('Location deleted successfully')
      setLocationToDelete(null)
    },
    onError: () => {
      toast.error('Failed to delete location')
      setLocationToDelete(null)
    }
  })

  const locations = data?.locations || []

  const handleDeleteConfirm = () => {
    if (locationToDelete) {
      deleteMutation.mutate(locationToDelete.id)
    }
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Error Loading Locations</h1>
          <p className="text-red-600">Failed to load locations. Please try again.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Location Management</h1>
          <p className="text-gray-600">Manage your lilikoi growing locations</p>
        </div>
        <Link href="/locations/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add New Location
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : locations.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <TreePine className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No locations yet</h3>
            <p className="text-gray-600 mb-4">
              Start by adding your first growing location to begin tracking harvests.
            </p>
            <Link href="/locations/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add First Location
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {locations.map((location) => (
            <Card key={location.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="h-5 w-5" />
                      {location.name}
                    </CardTitle>
                    {location.description && (
                      <CardDescription className="mt-1">
                        {location.description}
                      </CardDescription>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Link href={`/locations/${location.id}/edit`}>
                      <Button variant="ghost" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setLocationToDelete({ id: location.id, name: location.name })}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Location</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{location.name}"? This will permanently delete the location and all associated harvest and weather data. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel onClick={() => setLocationToDelete(null)}>
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleDeleteConfirm}
                            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <TreePine className="h-4 w-4 text-green-600" />
                    <span className="text-sm">
                      {location.treeCount} trees
                    </span>
                  </div>
                  
                  {location.latitude && location.longitude && (
                    <div className="text-xs text-gray-500">
                      GPS: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                    </div>
                  )}

                  <div className="border-t pt-3 mt-3">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-lg font-semibold text-green-600">
                          {location.totalHarvest.toFixed(1)}
                        </div>
                        <div className="text-xs text-gray-600">Total lbs</div>
                      </div>
                      <div>
                        <div className="text-lg font-semibold text-blue-600">
                          {location.averageHarvest.toFixed(1)}
                        </div>
                        <div className="text-xs text-gray-600">Avg/harvest</div>
                      </div>
                      <div>
                        <div className="text-lg font-semibold text-purple-600">
                          {location.harvestCount}
                        </div>
                        <div className="text-xs text-gray-600">Harvests</div>
                      </div>
                    </div>
                  </div>

                  <Link href={`/harvest?location=${location.id}`}>
                    <Button variant="outline" size="sm" className="w-full mt-3">
                      View Harvests
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}