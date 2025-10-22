"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ArrowLeft, MapPin } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

const locationSchema = z.object({
  name: z.string().min(1, "Location name is required").max(100, "Name too long"),
  latitude: z.number().min(-90).max(90).optional().or(z.literal('')),
  longitude: z.number().min(-180).max(180).optional().or(z.literal('')),
  treeCount: z.number().min(1, "Must have at least 1 tree").max(10000, "Too many trees"),
  description: z.string().max(500, "Description too long").optional(),
})

type LocationFormData = z.infer<typeof locationSchema>

async function createLocation(data: LocationFormData) {
  const locationData = {
    ...data,
    latitude: data.latitude === '' ? undefined : data.latitude,
    longitude: data.longitude === '' ? undefined : data.longitude,
    description: data.description || undefined,
  }

  const response = await fetch('/api/locations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(locationData),
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.error || 'Failed to create location')
  }

  return response.json()
}

export default function NewLocationPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isGettingLocation, setIsGettingLocation] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
  })

  const createLocationMutation = useMutation({
    mutationFn: createLocation,
    onSuccess: () => {
      // Invalidate the locations query to trigger a refetch
      queryClient.invalidateQueries({ queryKey: ['locations'] })
      toast.success("Location created successfully!")
      router.push('/locations')
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create location")
      console.error('Error creating location:', error)
    }
  })

  const handleGetCurrentLocation = () => {
    setIsGettingLocation(true)

    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by this browser")
      setIsGettingLocation(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setValue('latitude', parseFloat(position.coords.latitude.toFixed(6)))
        setValue('longitude', parseFloat(position.coords.longitude.toFixed(6)))
        toast.success("Location detected successfully")
        setIsGettingLocation(false)
      },
      (error) => {
        toast.error("Failed to get current location")
        setIsGettingLocation(false)
        console.error('Geolocation error:', error)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000
      }
    )
  }

  const onSubmit = (data: LocationFormData) => {
    createLocationMutation.mutate(data)
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href="/locations">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Locations
          </Button>
        </Link>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Add New Location</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Location Name *</Label>
              <Input
                id="name"
                placeholder="e.g., North Field, Backyard Grove"
                {...register('name')}
              />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="treeCount">Number of Trees *</Label>
              <Input
                id="treeCount"
                type="number"
                min="1"
                max="10000"
                placeholder="Enter number of lilikoi trees"
                {...register('treeCount', { valueAsNumber: true })}
              />
              {errors.treeCount && (
                <p className="text-sm text-red-500">{errors.treeCount.message}</p>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>GPS Coordinates (Optional)</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGetCurrentLocation}
                  disabled={isGettingLocation}
                >
                  <MapPin className="h-4 w-4 mr-2" />
                  {isGettingLocation ? "Getting Location..." : "Get Current Location"}
                </Button>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="0.000001"
                    placeholder="-90 to 90"
                    {...register('latitude', { valueAsNumber: true })}
                  />
                  {errors.latitude && (
                    <p className="text-sm text-red-500">{errors.latitude.message}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="0.000001"
                    placeholder="-180 to 180"
                    {...register('longitude', { valueAsNumber: true })}
                  />
                  {errors.longitude && (
                    <p className="text-sm text-red-500">{errors.longitude.message}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Input
                id="description"
                placeholder="Additional notes about this location"
                {...register('description')}
              />
              {errors.description && (
                <p className="text-sm text-red-500">{errors.description.message}</p>
              )}
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={createLocationMutation.isPending} className="min-w-[120px]">
                {createLocationMutation.isPending ? "Creating..." : "Create Location"}
              </Button>
              <Link href="/locations">
                <Button variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}