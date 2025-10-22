"use client"

import { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { ArrowUpDown, Edit, Trash2 } from "lucide-react"
import Link from "next/link"
import { Harvest, Location } from "@/lib/types"

export type HarvestWithLocation = Harvest & { location: Location }

export const harvestColumns: ColumnDef<HarvestWithLocation>[] = [
  {
    accessorKey: "date",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Date
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      return format(new Date(row.getValue("date")), "MMM dd, yyyy")
    },
  },
  {
    accessorKey: "location",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Location
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const location = row.getValue("location") as Location
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          {location.name}
        </span>
      )
    },
  },
  {
    id: "totalCount",
    accessorFn: (row) => row.smallCount + row.largeCount,
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Fruit Count
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const harvest = row.original
      return (
        <div className="font-medium">
          <div className="text-base">{harvest.smallCount + harvest.largeCount}</div>
          <div className="text-xs text-gray-500">
            S: {harvest.smallCount} / L: {harvest.largeCount}
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "liquidVolumeOz",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Liquid (oz)
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      return (
        <div className="font-medium text-blue-600">
          {row.getValue<number>("liquidVolumeOz").toFixed(1)} oz
        </div>
      )
    },
  },
  {
    accessorKey: "weight",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Weight (lbs)
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const weight = row.getValue<number | null>("weight")
      return weight ? (
        <div className="text-gray-700">{weight.toFixed(1)} lbs</div>
      ) : (
        <div className="text-gray-400 text-sm">-</div>
      )
    },
  },
  {
    accessorKey: "notes",
    header: "Notes",
    cell: ({ row }) => {
      const notes = row.getValue<string | null>("notes")
      if (!notes) return <div className="text-gray-400 text-sm">-</div>

      const truncated = notes.length > 50 ? notes.substring(0, 50) + "..." : notes
      return (
        <div className="max-w-[200px] truncate text-sm" title={notes}>
          {truncated}
        </div>
      )
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const harvest = row.original
      return (
        <div className="flex items-center gap-2">
          <Link href={`/harvest/${harvest.id}/edit`}>
            <Button variant="ghost" size="sm">
              <Edit className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      )
    },
  },
]
