# GitHub Copilot Instructions for MathHub

## Project Overview

MathHub is a full-stack educational web application for math practice, featuring arithmetic and abacus tests. The application is built with a modern tech stack and supports Progressive Web App (PWA) functionality.

### Architecture

- **Monorepo Structure**: Root contains client, server, and legacy client folders
- **Frontend**: React + Vite + TypeScript (Progressive Web App)
- **Backend**: Express.js + GraphQL + Apollo Server + TypeScript
- **Database**: MongoDB with Prisma ORM
- **API Layer**: GraphQL (primary) + REST endpoints (push notifications)

## Technology Stack

### Client (`/client`)

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 5
- **UI Library**: Radix UI + shadcn/ui components
- **Styling**: Tailwind CSS with animations
- **Routing**: React Router DOM v6
- **State Management**: React Context, custom hooks
- **GraphQL Client**: Apollo Client
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts
- **PWA**: vite-plugin-pwa with Workbox
- **Testing**: Vitest
- **Package Manager**: npm

### Server (`/server`)

- **Framework**: Express.js with TypeScript
- **GraphQL**: Apollo Server + @grapi/server
- **Database**: MongoDB with Prisma ORM
- **Data Source**: @grapi/mongodb
- **Push Notifications**: web-push
- **CORS**: Configured for local development (localhost:3000)
- **Package Manager**: Yarn

### Development Ports

- Client: `http://localhost:3000`
- Server: `http://localhost:4000`
- GraphQL Playground: `http://localhost:4000/graphql`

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

5. **GraphQL**:
   - Queries/Mutations in `/client/src/lib/gql_queries.ts`
   - Use Apollo Client hooks (`useQuery`, `useMutation`)

### Server Code Style

1. **Structure**:

   - GraphQL schema in `/server/src/graphql/schema.graphql`
   - REST routes in `/server/src/routes`
   - Utilities in `/server/src/lib`
   - Plugins for GraphQL in root of `src`

2. **TypeScript**:

   - Use explicit types for function parameters and return values
   - Define interfaces for request/response objects
   - Use Prisma generated types where applicable

3. **Error Handling**:

   - Use try-catch blocks for async operations
   - Return meaningful error messages
   - Log errors to console

4. **Database**:
   - Use Prisma Client for database operations
   - Define models in `/server/prisma/schema.prisma`
   - Run `yarn prisma:gen` after schema changes

## File Organization

### Client Structure

```
client/
├── src/
│   ├── App.tsx                 # Main app with routing
│   ├── main.tsx                # Entry point
│   ├── components/             # Reusable components
│   │   ├── ui/                 # shadcn/ui components
│   │   ├── form/               # Form components
│   │   ├── blocks/             # Composite components
│   │   └── layout.tsx          # Layout components
│   ├── pages/                  # Page components
│   │   ├── Dashboard/
│   │   ├── AbacusTest/
│   │   ├── ArithmeticTest/
│   │   └── settings/
│   ├── hooks/                  # Custom React hooks
│   ├── lib/                    # Utils and types
│   └── assets/                 # Static assets
├── public/                     # Public assets
└── vite.config.ts             # Vite configuration
```

### Server Structure

```
server/
├── index.ts                    # Main server entry
├── src/
│   ├── graphql/
│   │   └── schema.graphql      # GraphQL schema
│   ├── routes/                 # REST API routes
│   │   ├── api.ts              # Router aggregator
│   │   └── push-notifications.ts
│   ├── lib/                    # Utilities
│   │   └── web-push.ts         # Push notification logic
│   └── test-plugin.ts          # GraphQL plugins
├── prisma/
│   └── schema.prisma           # Database schema
└── package.json
```

## Common Patterns

### Adding a New Feature

#### Client-side:

1. Create page component in `/client/src/pages/[Feature]/`
2. Add route in `/client/src/App.tsx`
3. Create necessary components in `/client/src/components/`
4. Add GraphQL queries/mutations to `/client/src/lib/gql_queries.ts`
5. Create custom hooks if needed in `/client/src/hooks/`
6. Add tests using Vitest

#### Server-side:

1. Update GraphQL schema in `/server/src/graphql/schema.graphql`
2. Add Prisma models if needed in `/server/prisma/schema.prisma`
3. Run `yarn prisma:gen` to generate types
4. For REST endpoints, add routes in `/server/src/routes/`
5. Test using GraphQL Playground or REST client

### State Management

- Use React Context for global state (theme, settings)
- Use local state with `useState` for component-specific state
- Use `useReducer` for complex state logic
- Apollo Client cache for GraphQL data

### Form Handling

1. Use React Hook Form with Zod schema validation
2. Create form schema with Zod
3. Use shadcn/ui form components
4. Handle submission with `useMutation` for GraphQL

### API Communication

- **GraphQL**: Primary method for CRUD operations
- **REST**: Used for push notifications and special endpoints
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

## Database (Prisma + MongoDB)

### Schema Updates

1. Modify `/server/prisma/schema.prisma`
2. Run `yarn prisma:gen` to generate client
3. No migrations needed for MongoDB
4. Update GraphQL schema to match

### Models

- Use MongoDB ObjectId for `@id` fields
- Use `@map("_id")` for MongoDB compatibility
- Use `@db.ObjectId` for ID fields
- Use `Json` type for flexible schemas

## Build and Deployment

### Development

```bash
# Client
cd client
npm install
npm run dev

# Server
cd server
yarn install
yarn serve
```

### Production Build

```bash
# Client
cd client
npm run build

# Server
cd server
yarn build
yarn start
```

### Docker

- Dockerfile provided at root
- Multi-stage build (server builder, UI builder, final)
- Alpine-based final image

### Environment Variables

#### Server (.env in /server)

```
MONGO_URI=mongodb+srv://...
MONGO_DATA_BASE_NAME=mathub
DATABASE_URL=mongodb+srv://...
PORT=4000
```

#### Client

```
# Proxy configured in package.json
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
3. Use GraphQL Playground for query testing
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

## GraphQL Schema Patterns

### Queries

```graphql
type Query {
  test(id: ID!): Test
  tests(type: TestType): [Test!]!
  testSetting(id: ID!): TestSetting
}
```

### Mutations

```graphql
type Mutation {
  createTest(data: CreateTestInput!): Test!
  updateTest(id: ID!, data: UpdateTestInput!): Test!
  deleteTest(id: ID!): Test!
}
```

### Using @grapi/server

- Models use `@Model` directive
- DataSource key matches MongoDB collection
- Use `Json` type for flexible fields
- Enums for fixed values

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
- `npm run pwa-icons` - Generate PWA icons

### Server

- `yarn serve` - Development with nodemon
- `yarn build` - Build TypeScript
- `yarn start` - Run production build
- `yarn prisma:gen` - Generate Prisma Client
- `yarn release` - Create new version tag

## Git Workflow

### Version Management

- Version in `package.json` (client and server)
- Tag commits before pushing: `git tag v{version}`
- Push tags: `git push origin v{version}`

### Branch Strategy

- Main branch: `mathub-vite`
- Feature branches from main
- Commit messages: descriptive and concise

## When to Use REST vs GraphQL

### Use GraphQL for:

- CRUD operations on Tests and TestSettings
- Querying with filters and relations
- Batch operations
- Complex data fetching

### Use REST for:

- Push notification subscriptions
- File uploads (if added)
- Webhooks
- Third-party integrations

## Security Considerations

1. Validate all user inputs with Zod
2. Sanitize data before database operations
3. Use environment variables for secrets
4. Implement rate limiting (future enhancement)
5. Validate CORS origins in production
6. Secure MongoDB connection strings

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

**Last Updated**: November 1, 2025
**Version**: 1.0.0
**Maintainer**: hareeshbabu82ns
