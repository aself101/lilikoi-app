"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLocalStorage } from "@/hooks/use-local-storage"
import { Location } from "@/lib/types"
import { format } from "date-fns"
import { toast } from "sonner"

const harvestSchema = z.object({
  locationId: z.string().min(1, "Location is required"),
  weight: z.number().min(0, "Weight cannot be negative").optional().or(z.nan()),
  date: z.string().min(1, "Date is required"),
  weekEnd: z.string().optional(),
  smallCount: z.number().int().min(0, "Count cannot be negative").or(z.nan()),
  largeCount: z.number().int().min(0, "Count cannot be negative").or(z.nan()),
  liquidVolumeOz: z.number().min(0, "Volume cannot be negative").or(z.nan()),
  notes: z.string().optional(),
})

type HarvestFormData = z.infer<typeof harvestSchema>

interface HarvestEntryFormProps {
  locations: Location[]
  onSubmit: (data: HarvestFormData) => Promise<void>
  onSuccess?: () => void
  initialData?: Partial<HarvestFormData>
  isEditing?: boolean
}

export function HarvestEntryForm({
  locations,
  onSubmit,
  onSuccess,
  initialData,
  isEditing = false
}: HarvestEntryFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formDraft, setFormDraft] = useLocalStorage<Partial<HarvestFormData>>(
    'harvest-form-draft',
    {}
  )

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<HarvestFormData>({
    resolver: zodResolver(harvestSchema),
    defaultValues: {
      date: format(new Date(), 'yyyy-MM-dd'),
      smallCount: 0,
      largeCount: 0,
      liquidVolumeOz: 0,
      ...formDraft,
      ...initialData,
    },
  })

  const watchedValues = watch()

  const handleFormSubmit = async (data: HarvestFormData) => {
    setIsLoading(true)
    try {
      const harvestData = {
        ...data,
        weight: data.weight && !isNaN(data.weight) ? parseFloat(data.weight.toString()) : undefined,
        date: new Date(data.date).toISOString(),
        weekEnd: data.weekEnd ? new Date(data.weekEnd).toISOString() : undefined,
        smallCount: parseInt(data.smallCount.toString()) || 0,
        largeCount: parseInt(data.largeCount.toString()) || 0,
        liquidVolumeOz: parseFloat(data.liquidVolumeOz.toString()) || 0,
      }

      await onSubmit(harvestData)

      // Clear draft storage for both create and edit
      setFormDraft({})

      if (!isEditing) {
        reset({
          date: format(new Date(), 'yyyy-MM-dd'),
          locationId: data.locationId,
        })
        toast.success("Harvest entry saved successfully!")
      } else {
        toast.success("Harvest entry updated successfully!")
      }

      onSuccess?.()
    } catch (error) {
      toast.error(isEditing ? "Failed to update harvest entry" : "Failed to save harvest entry")
      console.error('Error submitting harvest:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAutoSave = () => {
    if (!isEditing) {
      setFormDraft(watchedValues)
    }
  }

  return (
    <form 
      onSubmit={handleSubmit(handleFormSubmit)} 
      className="space-y-6"
      onChange={handleAutoSave}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="locationId">Location *</Label>
          <Select
            value={watchedValues.locationId}
            onValueChange={(value) => setValue('locationId', value)}
          >
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select a location" />
            </SelectTrigger>
            <SelectContent>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name} ({location.treeCount} trees)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.locationId && (
            <p className="text-sm text-red-500">{errors.locationId.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="date">Harvest Date *</Label>
          <Input
            id="date"
            type="date"
            max={format(new Date(), 'yyyy-MM-dd')}
            className="h-11"
            {...register('date')}
          />
          {errors.date && (
            <p className="text-sm text-red-500">{errors.date.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="weekEnd">Week End Date</Label>
          <Input
            id="weekEnd"
            type="date"
            className="h-11"
            {...register('weekEnd')}
          />
          {errors.weekEnd && (
            <p className="text-sm text-red-500">{errors.weekEnd.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="weight">Total Weight (lbs)</Label>
          <Input
            id="weight"
            type="number"
            step="0.1"
            min="0"
            placeholder="Optional"
            className="h-11"
            {...register('weight', { valueAsNumber: true })}
          />
          {errors.weight && (
            <p className="text-sm text-red-500">{errors.weight.message}</p>
          )}
        </div>
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Fruit Count</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Label htmlFor="smallCount">Small Count *</Label>
            <Input
              id="smallCount"
              type="number"
              min="0"
              step="1"
              placeholder="0"
              className="h-11"
              {...register('smallCount', { valueAsNumber: true })}
            />
            {errors.smallCount && (
              <p className="text-sm text-red-500">{errors.smallCount.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="largeCount">Large Count *</Label>
            <Input
              id="largeCount"
              type="number"
              min="0"
              step="1"
              placeholder="0"
              className="h-11"
              {...register('largeCount', { valueAsNumber: true })}
            />
            {errors.largeCount && (
              <p className="text-sm text-red-500">{errors.largeCount.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Total Count</Label>
            <div className="h-11 px-3 py-2 rounded-md border border-input bg-muted flex items-center">
              <span className="text-sm font-medium">
                {(watchedValues.smallCount || 0) + (watchedValues.largeCount || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Liquid Measurements</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Label htmlFor="liquidVolumeOz">Liquid Volume (fl oz) *</Label>
            <Input
              id="liquidVolumeOz"
              type="number"
              step="0.1"
              min="0"
              placeholder="0.0"
              className="h-11"
              {...register('liquidVolumeOz', { valueAsNumber: true })}
            />
            {errors.liquidVolumeOz && (
              <p className="text-sm text-red-500">{errors.liquidVolumeOz.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Cups per Fruit</Label>
            <div className="h-11 px-3 py-2 rounded-md border border-input bg-muted flex items-center">
              <span className="text-sm">
                {((watchedValues.smallCount || 0) + (watchedValues.largeCount || 0)) > 0
                  ? ((watchedValues.liquidVolumeOz || 0) / 8 / ((watchedValues.smallCount || 0) + (watchedValues.largeCount || 0))).toFixed(3)
                  : '0.000'}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Tablespoons per Fruit</Label>
            <div className="h-11 px-3 py-2 rounded-md border border-input bg-muted flex items-center">
              <span className="text-sm">
                {((watchedValues.smallCount || 0) + (watchedValues.largeCount || 0)) > 0
                  ? ((watchedValues.liquidVolumeOz || 0) * 2 / ((watchedValues.smallCount || 0) + (watchedValues.largeCount || 0))).toFixed(3)
                  : '0.000'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t pt-6">
        <div className="space-y-2">
          <Label htmlFor="notes">Notes</Label>
          <Input
            id="notes"
            type="text"
            placeholder="Optional notes about this harvest"
            className="h-11"
            {...register('notes')}
          />
        </div>
      </div>

      <div className="flex gap-4">
        <Button 
          type="submit" 
          disabled={isLoading}
          size="lg"
          className="min-w-[120px]"
        >
          {isLoading ? "Saving..." : isEditing ? "Update Entry" : "Save Harvest"}
        </Button>
        
        {!isEditing && (
          <Button 
            type="button" 
            variant="outline"
            onClick={() => {
              reset({
                date: format(new Date(), 'yyyy-MM-dd'),
              })
              setFormDraft({})
            }}
          >
            Clear Form
          </Button>
        )}
      </div>
    </form>
  )
}