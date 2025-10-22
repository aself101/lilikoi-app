export const APP_CONFIG = {
  name: 'Lilikoi Production Tracker',
  description: 'Track and analyze your lilikoi harvest data',
  version: '1.0.0',
} as const

export const HARVEST_CONSTRAINTS = {
  weight: {
    min: 0,
  },
  count: {
    min: 0,
  },
  liquidVolume: {
    min: 0,
  },
  date: {
    min: new Date('2020-01-01'),
    max: new Date(),
  },
} as const

export const CHART_COLORS = {
  primary: 'hsl(142 76% 36%)',
  secondary: 'hsl(204 94% 94%)',
  accent: 'hsl(48 96% 53%)',
  muted: 'hsl(240 4.8% 95.9%)',
} as const

export const ROUTES = {
  home: '/',
  dashboard: '/dashboard',
  harvest: '/harvest',
  analytics: '/analytics',
  import: '/import',
  export: '/export',
  settings: '/settings',
} as const

export const API_ENDPOINTS = {
  harvests: '/api/harvests',
  locations: '/api/locations',
  analytics: '/api/analytics',
  weather: '/api/weather',
  import: '/api/import/csv',
  export: '/api/export/csv',
  viability: '/api/viability',
} as const

export const STORAGE_KEYS = {
  theme: 'lilikoi-theme',
  harvestDraft: 'lilikoi-harvest-draft',
  filterPresets: 'lilikoi-filter-presets',
} as const