# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Lilikoi Production Tracker - A Next.js web application for tracking and analyzing passion fruit (lilikoi) harvest data with commercial viability assessment. Features mobile-responsive data entry, production analytics, CSV import/export, weather correlation, and revenue projections.

**Tech Stack**: Next.js 15 (App Router), React 18, TypeScript, Prisma ORM, NextAuth.js, Tailwind CSS, shadcn/ui, Recharts, React Query

## Development Commands

```bash
# Development
npm run dev              # Start dev server at http://localhost:3000
npm run build           # Production build
npm run start           # Start production server
npm run lint            # Run ESLint
npm run type-check      # TypeScript type checking without emitting

# Database (Prisma)
npx prisma generate     # Generate Prisma Client after schema changes
npx prisma migrate dev  # Create and apply development migrations
npx prisma studio       # Open Prisma Studio database GUI
npx prisma db push      # Push schema changes without migrations (dev only)
```

## Architecture

### Database Schema (file1.sql)

The Prisma schema defines the complete data model with these core entities:

- **User**: Authentication with NextAuth, supports 2FA, roles (USER/ADMIN), preferences (JSON)
- **Location**: Farm locations with GPS coordinates, tree counts, linked to harvests and weather
- **Harvest**: Core data records with weight, date, notes, indexed by userId+date and locationId+date
- **WeatherData**: Temperature, rainfall, humidity, wind speed per location/date (unique constraint)
- **Notification**: System notifications with types (HARVEST_REMINDER, DATA_PROCESSED, MILESTONE_REACHED, WEATHER_ALERT)
- **FilterPreset**: User-saved filter configurations for harvest queries

Database uses SQLite in development (`DATABASE_URL=file:./dev.db`), PostgreSQL in production.

### Authentication (lib/auth.ts)

NextAuth.js configuration with:
- Credentials provider using bcrypt password comparison
- JWT session strategy with role-based access
- Custom pages: `/auth/login`, `/auth/register`
- Session callback adds userId and role to JWT
- All protected API routes use `getServerSession(authOptions)` pattern

### API Routes (app/api/)

All API routes follow this pattern:
1. Authenticate with `getServerSession(authOptions)`
2. Validate input with Zod schemas
3. Verify resource ownership (userId checks)
4. Use Prisma client (`db`) for database operations
5. Return structured JSON responses with error handling

**Key endpoints**:
- `/api/harvests` - GET (list with pagination/filtering), POST (create)
- `/api/harvests/[id]` - GET, PUT, DELETE (individual harvest operations)
- `/api/harvests/analytics` - GET production metrics
- `/api/harvests/export` - CSV export
- `/api/locations` - Location management
- `/api/import/csv` - Batch harvest import
- `/api/auth/register` - User registration

Query parameters for `/api/harvests`:
- `page`, `limit` - Pagination
- `locationId` - Filter by location
- `startDate`, `endDate` - Date range filtering
- `search` - Search in notes and location names

### Component Architecture

**Form Components** (`components/forms/`):
- Use `react-hook-form` + `@hookform/resolvers/zod` for validation
- Auto-save to localStorage via `useLocalStorage` hook
- Mobile-optimized with large tap targets (44px minimum)
- All forms use shadcn/ui components (Input, Select, Label, Button)

**Chart Components** (`components/charts/`):
- Built with Recharts library
- Support dark mode via CSS custom properties
- Use `useMemo` for expensive calculations
- Responsive breakpoints for mobile/desktop

**UI Components** (`components/ui/`):
- shadcn/ui component library
- Styled with Tailwind CSS and class-variance-authority
- Theme-aware using `next-themes` provider

### State Management

- **Server State**: React Query (`@tanstack/react-query`) for API data, caching, and invalidation
- **Local State**: Zustand for client-side global state
- **Form State**: react-hook-form for form validation and submission
- **Persistence**: localStorage via custom `useLocalStorage` hook

### Type Definitions (lib/types.ts)

Core interfaces:
- `Harvest` - includes optional `location` relation
- `Location` - includes optional `coordinates` object
- `ProductionMetrics` - aggregated harvest statistics
- `ViabilityAnalysis` - commercial projections with scenarios
- `FilterCriteria` - structured query filters
- `CSVHarvestData` - import/export format

All API responses should match these interfaces.

### Constants (lib/constants.ts)

Application-wide constants:
- `HARVEST_CONSTRAINTS` - weight (0.1-50 lbs), date validation
- `CHART_COLORS` - HSL colors for charts with dark mode support
- `ROUTES` - application route paths
- `API_ENDPOINTS` - API route paths
- `STORAGE_KEYS` - localStorage key names

Use these constants instead of magic strings/numbers.

## Key Implementation Patterns

### API Route Authentication Pattern

```typescript
const session = await getServerSession(authOptions)
if (!session?.user?.id) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
```

### Resource Ownership Verification

Always verify user owns the resource before operations:

```typescript
const resource = await db.harvest.findFirst({
  where: {
    id: params.id,
    userId: session.user.id, // Ownership check
  }
})
```

### Prisma Query Patterns

- Use `include` for relations: `include: { location: { select: {...} } }`
- Use `Promise.all()` for parallel queries (e.g., data + count)
- Apply pagination: `skip: (page - 1) * limit, take: limit`
- Use indexed fields in WHERE clauses (userId, date, locationId)

### Form Validation

All forms use Zod schemas with constraints from `HARVEST_CONSTRAINTS`:

```typescript
const schema = z.object({
  weight: z.number().min(0.1).max(50),
  date: z.string().datetime(),
})
```

Validation errors return 400 with details:

```typescript
if (error instanceof z.ZodError) {
  return NextResponse.json(
    { error: 'Invalid data', details: error.errors },
    { status: 400 }
  )
}
```

### TypeScript Path Aliases

Use `@/*` for absolute imports: `import { db } from '@/lib/database'`

## Important Files

- **file1.sql** - Complete Prisma schema (copy to prisma/schema.prisma if setting up database)
- **lib/database.ts** - Prisma client singleton with query logging in dev
- **lib/auth.ts** - NextAuth configuration
- **lib/types.ts** - TypeScript interfaces for all entities
- **.env.local** - Environment variables (DATABASE_URL, NEXTAUTH_SECRET, API keys)

## Development Notes

### Mobile-First Design
- All forms must have 44px minimum tap targets
- Use responsive breakpoints: mobile-first with Tailwind's sm/md/lg/xl
- Test on 5+ inch screens minimum
- Offline capability via service workers for field use

### Performance Requirements
- Dashboard charts must load < 3 seconds
- CSV import process < 10 seconds for 1000+ records
- Use `useMemo` for expensive calculations
- Implement lazy loading for large datasets

### Security Considerations
- All data transmission via HTTPS
- Passwords hashed with bcrypt (12 rounds)
- JWT tokens expire in 24 hours
- Never expose user data across user boundaries
- Validate dates are not in the future for harvest entries

### Data Validation
- Weight: 0.1 - 50 lbs
- Dates: Cannot be in future, minimum 2020-01-01
- Location verification: Must belong to authenticated user
- CSV imports: Validate before batch processing

## Common Tasks

**Adding a new API endpoint:**
1. Create route.ts in app/api/[endpoint]/
2. Define Zod schema for request validation
3. Add session authentication check
4. Implement database operations with ownership verification
5. Add error handling for Zod and database errors

**Adding a new page:**
1. Create page.tsx in app/[route]/
2. Fetch data server-side or use React Query client-side
3. Use existing components from components/ directory
4. Apply mobile-responsive design with Tailwind classes

**Database schema changes:**
1. Update file1.sql (or prisma/schema.prisma if exists)
2. Run `npx prisma generate` to update client
3. Run `npx prisma migrate dev --name description` for migrations
4. Update TypeScript types in lib/types.ts

**Adding a new form:**
1. Create component in components/forms/
2. Define Zod validation schema matching API requirements
3. Use react-hook-form with zodResolver
4. Implement auto-save with useLocalStorage hook
5. Use shadcn/ui components for UI elements
