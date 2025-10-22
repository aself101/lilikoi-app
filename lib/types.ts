export interface User {
  id: string
  email: string
  createdAt: Date
  updatedAt: Date
}

export interface Location {
  id: string
  userId: string
  name: string
  coordinates?: {
    latitude: number
    longitude: number
  }
  treeCount: number
  createdAt: Date
  updatedAt: Date
}

export interface Harvest {
  id: string
  userId: string
  locationId: string
  weight?: number
  date: Date
  weekEnd?: Date
  smallCount: number
  largeCount: number
  liquidVolumeOz: number
  notes?: string
  weatherData?: WeatherData
  createdAt: Date
  updatedAt: Date
  location?: Location
  // Calculated fields
  totalCount?: number
  cupsPerFruit?: number
  tablespoonsPerFruit?: number
}

export interface WeatherData {
  id: string
  locationId: string
  date: Date
  temperature: number
  rainfall: number
  humidity: number
  createdAt: Date
}

export interface ProductionMetrics {
  totalWeight: number
  totalLiquidOz: number
  averageYieldPerTree: number
  harvestCount: number
  dateRange: {
    start: Date
    end: Date
  }
}

export interface ViabilityAnalysis {
  revenue: {
    current: number
    projected: number
  }
  costs: {
    fixed: number
    variable: number
  }
  breakEven: {
    liquidVolumeOz: number  // Changed from weight to liquidVolumeOz
    price: number
  }
  scenarios: {
    optimistic: number
    realistic: number
    pessimistic: number
  }
}

export interface CSVHarvestData {
  date: string
  weight?: string
  weekEnd?: string
  smallCount?: string
  largeCount?: string
  liquidVolumeOz?: string
  location: string
  notes?: string
}

export type FilterCriteria = {
  dateRange?: {
    start: Date
    end: Date
  }
  locationIds?: string[]
  weightRange?: {
    min: number
    max: number
  }
  searchQuery?: string
}