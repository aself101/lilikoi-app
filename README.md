# Lilikoi Production Tracker

A comprehensive web application for tracking and analyzing lilikoi (passion fruit) harvest data with commercial viability assessment capabilities.

## Features

- **Mobile-Responsive Harvest Tracking**: Quick data entry optimized for field use
- **Production Analytics Dashboard**: Interactive charts and production metrics
- **Historical Data Management**: CSV import/export functionality
- **Weather Correlation Analysis**: Integrate weather data with harvest patterns
- **Commercial Viability Assessment**: Revenue projections and break-even analysis
- **Dark Mode Support**: Optimized for various lighting conditions

## Technology Stack

- **Framework**: Next.js 15 with App Router
- **Frontend**: React 18, TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **State Management**: React Query + Zustand
- **Charts**: Recharts library
- **Database**: SQLite (development), PostgreSQL (production)
- **Deployment**: Vercel

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Git

### Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables**:
   ```bash
   cp .env.local .env.local
   ```
   Update the environment variables with your values.

3. **Start the development server**:
   ```bash
   npm run dev
   ```

4. **Open your browser**:
   Navigate to [http://localhost:3000](http://localhost:3000)

## Project Structure

```
lilikoi-production-tracker/
├── app/                    # Next.js App Router pages and API routes
│   ├── api/               # API endpoints
│   ├── globals.css        # Global styles with CSS variables
│   ├── layout.tsx         # Root layout with theme setup
│   └── page.tsx          # Homepage
├── components/            # Reusable React components
│   └── ui/               # shadcn/ui components (to be added)
├── hooks/                # Custom React hooks
├── lib/                  # Utilities and configurations
│   ├── constants.ts      # Application constants
│   ├── types.ts         # TypeScript type definitions
│   └── utils.ts         # Utility functions
├── public/               # Static assets
└── Configuration files   # All configs in root level
```

## Development Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript compiler check

## Development Workflow

1. **Components**: Add new components to `components/` directory
2. **Pages**: Create new pages in `app/` directory using App Router
3. **API Routes**: Add API endpoints in `app/api/` directory
4. **Styling**: Use Tailwind CSS classes with shadcn/ui components
5. **Types**: Define interfaces in `lib/types.ts`
6. **Utils**: Add utility functions to `lib/utils.ts`

## Key Features Implementation

### Harvest Data Entry
- Mobile-optimized forms with validation
- Offline capability with service workers
- Auto-save functionality

### Analytics Dashboard
- Real-time production calculations
- Interactive charts with Recharts
- Responsive design for all devices

### Data Management
- CSV import/export with Papa Parse
- Data validation and error handling
- Backup and restore capabilities

### Weather Integration
- OpenWeatherMap API integration
- Correlation analysis with harvest data
- Weather overlay on charts

### Commercial Analysis
- Revenue projection algorithms
- Break-even analysis
- Scenario modeling (optimistic/realistic/pessimistic)

## Configuration

The project is pre-configured with:

- **TypeScript**: Strict mode with path aliases (`@/*`)
- **Tailwind CSS**: Custom theme with CSS variables for dark mode
- **ESLint**: Next.js recommended configuration
- **shadcn/ui**: Component system setup
- **Environment Variables**: Template in `.env.local`

## Next Steps for Development

1. **Set up database schema** (Prisma)
2. **Implement authentication** (NextAuth.js)
3. **Create harvest entry forms**
4. **Build analytics dashboard**
5. **Add CSV import/export functionality**
6. **Integrate weather API**
7. **Implement commercial analysis**

## Deployment

The application is optimized for deployment on Vercel:

1. Connect your GitHub repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

## Contributing

1. Follow the existing code patterns and conventions
2. Use TypeScript for all new code
3. Follow mobile-first responsive design principles
4. Test on multiple devices and screen sizes
5. Ensure accessibility compliance (WCAG 2.1 AA)

## Architecture Decisions

- **Next.js App Router**: For better performance and SEO
- **SQLite + PostgreSQL**: Environment-based database strategy  
- **React Query**: For server state management and caching
- **Tailwind CSS**: For rapid, consistent styling
- **TypeScript**: For type safety and better DX

Project structure is complete and ready for feature implementation!