# GitHub Copilot Instructions for MathHub

## Project Overview

MathHub is a full-stack educational web application for math practice, featuring arithmetic and abacus tests. The application has been modernized with a fresh tech stack while preserving all original logic.

### Architecture

- **Monorepo Structure**: Root contains client, server, and legacy folders
- **Frontend**: React + Vite + TypeScript
- **Backend**: Express.js + TypeScript (RESTful API)
- **Database**: SQLite with Prisma ORM
- **State Management**: TanStack Query (React Query)
- **Legacy Code**: Preserved in `/legacy` folder for reference

## Technology Stack

### Client (`/client`)

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 7
- **UI Library**: shadcn/ui (Radix UI primitives)
- **Styling**: Tailwind CSS v3
- **Routing**: React Router DOM v6
- **State Management**: TanStack Query (React Query)
- **HTTP Client**: Axios
- **Forms**: React Hook Form + Zod validation (to be migrated)
- **Charts**: Recharts (to be migrated)
- **Icons**: Lucide React
- **Utilities**: clsx, tailwind-merge, class-variance-authority
- **Package Manager**: npm

### Server (`/server`)

- **Framework**: Express.js with TypeScript
- **Database**: SQLite with Prisma ORM
- **API Style**: RESTful JSON endpoints
- **CORS**: Configured for localhost:3000
- **Push Notifications**: web-push (to be migrated)
- **Package Manager**: npm

### Legacy (`/legacy`)

- **Purpose**: Reference for feature migration
- **Contains**: Original client, server, and client-legacy implementations
- **DO NOT MODIFY**: Use only for reference

### Development Ports

- Client: `http://localhost:3000`
- Server: `http://localhost:4000`
- Database UI: `http://localhost:5555` (Prisma Studio)

## Code Style and Conventions

### General

1. Use TypeScript for all new code
2. Use functional components with hooks (no class components)
3. Prefer arrow functions for component definitions
4. Use ES6+ features (async/await, destructuring, spread operators)
5. Follow existing naming conventions in each directory

### Client Code Style

1. **Components**:
   - Use PascalCase for component files and names
   - Place reusable components in `/client/src/components`
   - Page components go in `/client/src/pages`
   - Use compound components pattern for complex UI
2. **Hooks**:
   - Custom hooks in `/client/src/hooks`
   - Prefix with `use` (e.g., `useCountDownTimer`)
   - Extract reusable logic into custom hooks
3. **Utils**:
   - Pure functions in `/client/src/lib`
   - Type definitions in separate `.ts` files
   - Test utilities with `.test.ts` or `.test.js`
4. **Styling**:

   - Use Tailwind utility classes
   - Use `clsx` or `cn` helper for conditional classes
   - Follow existing component patterns from shadcn/ui

5. **API Integration**:
   - API client in `/client/src/api/client.ts`
   - TanStack Query hooks in `/client/src/api/` (e.g., `tests.ts`, `test-settings.ts`)
   - Use custom hooks: `useTests()`, `useCreateTest()`, etc.

### Server Code Style

1. **Structure**:

   - Express routes in `/server/src/routes/`
   - Utilities in `/server/src/lib/`
   - Type definitions in `/server/src/types/`
   - Prisma client singleton in `/server/src/lib/prisma.ts`

2. **TypeScript**:

   - Use explicit types for function parameters and return values
   - Define interfaces in `/server/src/types/index.ts`
   - Use Prisma generated types where applicable
   - Type Express request/response objects

3. **Error Handling**:

   - Use try-catch blocks for async operations
   - Return meaningful error messages
   - Log errors to console
   - Use proper HTTP status codes

4. **Database**:
   - Use Prisma Client for database operations
   - Define models in `/server/prisma/schema.prisma`
   - Run `npm run prisma:generate` after schema changes
   - Use migrations: `npm run prisma:migrate`

## File Organization

### Client Structure

```
client/
├── src/
│   ├── App.tsx                 # Main app with routing
│   ├── main.tsx                # Entry point with QueryClient
│   ├── api/                    # API client & TanStack Query hooks
│   │   ├── client.ts           # Axios client configuration
│   │   ├── tests.ts            # Test-related queries/mutations
│   │   └── test-settings.ts    # Settings queries/mutations
│   ├── components/             # Reusable components
│   │   └── ui/                 # shadcn/ui components
│   ├── pages/                  # Page components
│   │   ├── Dashboard.tsx
│   │   ├── AbacusTest.tsx
│   │   ├── ArithmeticTest.tsx
│   │   └── Settings.tsx
│   ├── hooks/                  # Custom React hooks (to be migrated)
│   ├── lib/                    # Utils and types
│   │   └── utils.ts            # cn() helper and utilities
│   ├── types/                  # TypeScript type definitions
│   │   └── index.ts            # Shared types
│   └── assets/                 # Static assets
├── public/                     # Public assets
├── components.json             # shadcn/ui configuration
└── vite.config.ts             # Vite + proxy configuration
```

### Server Structure

```
server/
├── src/
│   ├── index.ts                # Express server entry
│   ├── routes/                 # REST API routes
│   │   ├── test.routes.ts      # Test CRUD endpoints
│   │   ├── test-setting.routes.ts  # Settings endpoints
│   │   └── push-notification.routes.ts  # Push notifications
│   ├── lib/                    # Utilities
│   │   └── prisma.ts           # Prisma client singleton
│   └── types/                  # TypeScript type definitions
│       └── index.ts            # Shared types
├── prisma/
│   ├── schema.prisma           # Database schema
│   ├── migrations/             # Database migrations
│   └── dev.db                  # SQLite database file
├── .env                        # Environment variables
└── package.json
```

## Common Patterns

### Adding a New Feature

#### Client-side:

1. Create page component in `/client/src/pages/`
2. Add route in `/client/src/App.tsx`
3. Create necessary components in `/client/src/components/`
4. Add TanStack Query hooks in `/client/src/api/`
5. Create custom hooks if needed in `/client/src/hooks/`
6. Add tests using Vitest

#### Server-side:

1. Add Prisma models if needed in `/server/prisma/schema.prisma`
2. Run `npm run prisma:generate` to generate types
3. Run `npm run prisma:migrate` to create migration
4. Create REST route in `/server/src/routes/`
5. Add route to `/server/src/index.ts`
6. Test using REST client or curl

### State Management

- Use TanStack Query for server state (data fetching)
- Use React Context for global client state (theme, settings)
- Use local state with `useState` for component-specific state
- Use `useReducer` for complex state logic
- TanStack Query cache for API data with automatic invalidation

### Form Handling

1. Use React Hook Form with Zod schema validation
2. Create form schema with Zod
3. Use shadcn/ui form components
4. Handle submission with TanStack Query mutations

### API Communication

- **REST API**: Primary method for all CRUD operations
- API client configured in `/client/src/api/client.ts`
- Use TanStack Query hooks for data fetching
- Automatic caching and invalidation
- Configure CORS in server for allowed origins

## Testing Guidelines

### Client Testing (Vitest)

1. Test utility functions in `.test.ts` files
2. Test complex hooks with mock data
3. Test critical business logic (calculations, validations)
4. Place tests next to source files

### Server Testing

1. Test database queries
2. Test GraphQL resolvers
3. Test REST endpoints
4. Test business logic in lib files

## PWA Features

### Service Worker

- File: `/client/src/sw.ts`
- Strategy: Inject Manifest
- Auto-updates on new versions

### Manifest

- Configured in `/client/vite.config.ts`
- Icons in `/client/public/`
- Supports standalone mode

### Push Notifications

- Server: `/server/src/lib/web-push.ts`
- Client: `/client/src/hooks/useNotifications.tsx`
- REST endpoint: `/api/pushNotifications`

## Database (Prisma + SQLite)

### Schema Updates

1. Modify `/server/prisma/schema.prisma`
2. Run `npm run prisma:generate` to generate client
3. Run `npm run prisma:migrate` to apply migrations
4. Update type definitions to match

### Models

- Use UUID for `@id` fields with `@default(uuid())`
- SQLite stores JSON as strings (parse/stringify required)
- Use `String` type for TestType enum values
- Migrations are required for schema changes

## Build and Deployment

### Development

```bash
# Client
cd client
npm install
npm run dev

# Server
cd server
npm install
npm run dev
```

### Production Build

```bash
# Client
cd client
npm run build

# Server
cd server
npm run build
npm start
```

### Docker

- Dockerfile provided at root
- Multi-stage build (server builder, UI builder, final)
- Alpine-based final image

### Environment Variables

#### Client

```
# Proxy configured in vite.config.ts
VITE_API_URL=http://localhost:4000
```

## Feature Domains

### Abacus Test

- Settings configuration
- Question generation
- Test execution with timer
- Results summary and analytics
- Located in `/client/src/pages/AbacusTest/`

### Arithmetic Test

- Multiple operation types (add, subtract, multiply, divide)
- Configurable difficulty
- Time limits and question counts
- Performance tracking
- Located in `/client/src/pages/ArithmeticTest/`

### Dashboard

- Test history
- Performance charts (Recharts)
- Quick access to tests
- Located in `/client/src/pages/Dashboard/`

### Settings

- General app settings
- Theme toggle (light/dark)
- Notification preferences
- Located in `/client/src/pages/settings/`

## Best Practices for AI Assistance

### When Adding Features

1. Check existing patterns in similar features
2. Follow the established file structure
3. Reuse existing components and hooks
4. Update types and schemas consistently
5. Add proper error handling
6. Consider mobile/PWA experience

### When Refactoring

1. Maintain backward compatibility
2. Update all related files (types, schemas, queries)
3. Test affected features
4. Keep consistent code style

### When Debugging

1. Check browser console for client errors
2. Check server logs for API errors
3. Use REST client or curl for API testing
4. Verify CORS settings for cross-origin issues
5. Check network tab for failed requests

### Code Generation Preferences

1. Generate TypeScript, not JavaScript
2. Use functional components with hooks
3. Include proper types and interfaces
4. Add JSDoc comments for complex functions
5. Follow existing naming conventions
6. Use existing utility functions
7. Implement responsive design with Tailwind

## Additional Notes

### Legacy Client

- `/client-legacy` contains older Create React App version
- Do not modify legacy code
- Reference for migration purposes only

### Icons and Assets

- Use Lucide React for icons
- Generate PWA assets with `npm run pwa-icons`
- Place static assets in `/client/public/`

### Theme System

- Uses `next-themes` for theme management
- Theme provider in `/client/src/components/theme-provider.tsx`
- Toggle component in `/client/src/components/mode-toggle.tsx`
- Tailwind dark mode class strategy

### Performance Considerations

1. Use React.memo for expensive components
2. Implement virtualization for long lists
3. Optimize images and assets
4. Code-split routes with React.lazy
5. Use Apollo Client cache effectively

## Scripts Reference

### Client

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run test` - Run tests with Vitest
- `npm run lint` - Lint code

### Server

- `npm run dev` - Development with hot reload (tsx watch)
- `npm run build` - Build TypeScript
- `npm start` - Run production build
- `npm run prisma:generate` - Generate Prisma Client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio UI

### Root

- `npm run dev` - Run both client and server concurrently
- `npm run build` - Build both client and server
- `npm start` - Run production builds
- `npm run install:all` - Install all dependencies
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run migrations
- `npm run prisma:studio` - Open Prisma Studio

## Git Workflow

### Version Management

- Version in `package.json` (client and server)
- Tag commits before pushing: `git tag v{version}`
- Push tags: `git push origin v{version}`

### Branch Strategy

- Main branch: `next`
- Feature branches from main
- Commit messages: descriptive and concise

## Security Considerations

1. Validate all user inputs with Zod
2. Sanitize data before database operations
3. Use environment variables for secrets
4. Implement rate limiting (future enhancement)
5. Validate CORS origins in production
6. Secure SQLite database file access

## Additional Notes

### Legacy Client

- `/client-legacy` contains older Create React App version
- Do not modify legacy code
- Reference for migration purposes only

### Icons and Assets

- Use Lucide React for icons
- Generate PWA assets with `npm run pwa-icons`
- Place static assets in `/client/public/`

### Theme System

- Uses `next-themes` for theme management
- Theme provider in `/client/src/components/theme-provider.tsx`
- Toggle component in `/client/src/components/mode-toggle.tsx`
- Tailwind dark mode class strategy

### Performance Considerations

1. Use React.memo for expensive components
2. Implement virtualization for long lists
3. Optimize images and assets
4. Code-split routes with React.lazy
5. Use TanStack Query cache effectively

## Future Enhancement Ideas

When suggesting improvements, consider:

1. User authentication and profiles
2. Social features (sharing, leaderboards)
3. More test types (multiplication tables, fractions)
4. Adaptive difficulty based on performance
5. Offline mode improvements
6. Export test results (PDF, CSV)
7. Parent/teacher dashboard
8. Gamification elements
9. Multi-language support
10. Accessibility improvements (WCAG compliance)

---

**Note**: The `legacy/` folder contains the original implementation for reference during migration. Do not modify files in `legacy/`.

**Last Updated**: November 1, 2025
**Version**: 1.0.0
**Maintainer**: hareeshbabu82ns
