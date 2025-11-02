# MathHub App Architecture Investigation

## Executive Summary

MathHub is a full-stack Progressive Web Application (PWA) designed for mathematics practice and education. The application follows a modern monorepo structure with a TypeScript-based Express.js GraphQL API backend and a React + Vite frontend with PWA capabilities.

## Repository Structure

```
mathub/
├── .github/
│   └── copilot-instructions.md    # GitHub Copilot configuration (NEW)
├── client/                         # Vite + React Frontend (Active)
├── client-legacy/                  # Legacy Create React App (Deprecated)
├── server/                         # Express + GraphQL API
├── Dockerfile                      # Multi-stage Docker build
├── package.json                    # Root package config
└── README.md                       # Project documentation
```

## Technology Stack Deep Dive

### Backend Architecture (`/server`)

#### Core Technologies

- **Runtime**: Node.js 18+
- **Framework**: Express.js 4.19.2
- **GraphQL**: Apollo Server 3.13.0 with @grapi/server
- **Database**: MongoDB with Prisma ORM 5.12.1
- **Language**: TypeScript 5.4.4
- **Package Manager**: Yarn 1.22.22 ✅ (Installed)

#### Server Structure

```
server/
├── index.ts                        # Main entry point
│   ├── Express app initialization
│   ├── CORS configuration
│   ├── Apollo Server setup
│   └── HTTP server creation
├── src/
│   ├── graphql/
│   │   └── schema.graphql          # GraphQL schema definition
│   ├── routes/
│   │   ├── api.ts                  # REST API router
│   │   └── push-notifications.ts   # Push notification endpoints
│   ├── lib/
│   │   └── web-push.ts             # Web Push utilities
│   └── test-plugin.ts              # GraphQL plugins
├── prisma/
│   └── schema.prisma               # Database schema (MongoDB)
└── dist/                           # Compiled output (gitignored)
```

#### Key Features

1. **GraphQL API** (Port 4000)

   - Schema-first approach with `.graphql` file
   - Playground enabled for development
   - @grapi integration for MongoDB
   - Models: `Test`, `TestSetting`, `PushSubscription`

2. **Data Layer**

   - MongoDB Atlas connection
   - Prisma ORM for type-safe queries
   - Binary targets for multiple platforms (Docker support)
   - Collections: Tests, TestSettings, PushSubscriptions

3. **REST Endpoints**

   - `/api/pushNotifications` - Web Push subscription management
   - CORS enabled for localhost:3000

4. **Environment Configuration**
   ```
   MONGO_URI=mongodb+srv://...
   MONGO_DATA_BASE_NAME=mathub
   DATABASE_URL=mongodb+srv://...
   PORT=4000
   ```

### Frontend Architecture (`/client`)

#### Core Technologies

- **Framework**: React 18.2.0
- **Build Tool**: Vite 5.2.0
- **Language**: TypeScript 5.2.2
- **UI Framework**: Radix UI + shadcn/ui
- **Styling**: Tailwind CSS 3.4.3
- **Routing**: React Router DOM 6.22.3
- **GraphQL Client**: Apollo Client 3.9.9
- **Forms**: React Hook Form + Zod
- **Charts**: Recharts 2.12.3
- **PWA**: vite-plugin-pwa 0.19.8
- **Package Manager**: npm

#### Client Structure

```
client/
├── src/
│   ├── main.tsx                    # App entry point
│   ├── App.tsx                     # Route configuration
│   ├── components/
│   │   ├── ui/                     # shadcn/ui components (Radix UI)
│   │   ├── form/                   # Form components
│   │   ├── blocks/                 # Composite components
│   │   ├── layout.tsx              # Layout wrapper
│   │   ├── Navbar.tsx              # Navigation
│   │   ├── SidebarNavigation.tsx  # Sidebar
│   │   ├── theme-provider.tsx     # Theme context
│   │   └── mode-toggle.tsx        # Dark mode toggle
│   ├── pages/
│   │   ├── Dashboard/              # Main dashboard
│   │   ├── AbacusTest/             # Abacus practice
│   │   │   ├── AbacusSettingsPage.tsx
│   │   │   ├── AbacusTestPage.tsx
│   │   │   └── AbacusTestSummaryPage.tsx
│   │   ├── ArithmeticTest/         # Arithmetic practice
│   │   └── settings/               # App settings
│   │       └── GeneralSettings.tsx
│   ├── hooks/
│   │   ├── CountDownTimer.ts      # Timer hook
│   │   ├── useNotifications.tsx   # Push notifications
│   │   └── useSpeechSynthesis.tsx # Text-to-speech
│   ├── lib/
│   │   ├── abacus_types.ts        # Abacus type definitions
│   │   ├── abacus_utils.ts        # Abacus logic
│   │   ├── gql_queries.ts         # GraphQL queries
│   │   └── utils.ts               # Common utilities
│   ├── assets/                     # Static assets
│   └── sw.ts                       # Service worker
├── public/                         # PWA assets
│   ├── pwa-64x64.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── robots.txt
├── vite.config.ts                  # Vite configuration
├── tailwind.config.ts              # Tailwind configuration
└── tsconfig.json                   # TypeScript config
```

#### Key Features

1. **Progressive Web App**

   - Service Worker with Workbox
   - Offline capability
   - Install prompts
   - Push notifications support
   - Auto-update strategy

2. **Responsive Design**

   - Tailwind CSS utility-first approach
   - Mobile-first responsive
   - Dark mode support (next-themes)
   - Accessible components (Radix UI)

3. **Routing Structure**

   ```
   /                           → Dashboard
   /abacus                     → Abacus Settings
   /abacus/new                 → Start Abacus Test
   /abacus/summary/:id         → Test Results
   /arithmetic                 → Arithmetic Settings (TBD)
   /settings                   → General Settings
   ```

4. **State Management**
   - React Context for global state (theme, settings)
   - Apollo Client cache for GraphQL data
   - Local state with hooks
   - Custom hooks for reusable logic

## Data Models

### GraphQL Schema

```graphql
enum TestType {
  ARITHMETIC
  ABACUS
}

type Test {
  id: ID!
  type: TestType!
  createdAt: DateTime!
  updatedAt: DateTime!
  questions: Json
  answers: [Answers!]!
  summary: Json
}

type TestSetting {
  id: ID!
  type: TestType!
  settings: Json
}
```

### Prisma Schema

```prisma
model PushSubscription {
  id       String  @id @default(auto()) @map("_id") @db.ObjectId
  endpoint String  @unique
  topic    String? @default("default")
  data     Json
}
```

## Application Features

### 1. Abacus Test Module (Active)

- **Settings Configuration**: Customizable test parameters
- **Test Execution**: Timed practice sessions
- **Visual Feedback**: Real-time progress indicators
- **Results Summary**: Detailed performance analytics
- **Data Persistence**: MongoDB storage via GraphQL

### 2. Arithmetic Test Module (Planned)

- **Operations**: Addition, subtraction, multiplication, division
- **Difficulty Levels**: Configurable ranges
- **Mixed Operations**: Random operation selection
- **Progress Tracking**: Historical performance

### 3. Dashboard

- **Test History**: View past attempts
- **Performance Charts**: Recharts visualizations
- **Quick Actions**: Start new tests
- **Statistics**: Overall performance metrics

### 4. Settings

- **Theme**: Light/Dark mode toggle
- **Notifications**: Push notification preferences
- **General**: App configuration options

## Development Workflow

### Setup Instructions

#### Prerequisites

```bash
# Node.js 22+, Yarn 1.22.22 ✅, npm
node --version    # v22.15.0 ✅
npm --version     # v10.9.2 ✅
yarn --version    # 1.22.22 ✅
```

#### Quick Start (Recommended)

```bash
# From root directory - runs both client and server concurrently
npm run install:all    # Install all dependencies
npm run prisma:gen     # Generate Prisma Client
npm run dev            # Start both services

# Both will be available at:
# - Client: http://localhost:3000
# - API: http://localhost:4000
# - GraphQL: http://localhost:4000/graphql
```

#### Backend Setup (Manual)

```bash
cd server
yarn install

# Configure environment
cp .env.example .env
# Edit .env with MongoDB credentials

# Generate Prisma Client
yarn prisma:gen

# Start development server
yarn serve          # Uses nodemon + ts-node
# Server runs on http://localhost:4000
# GraphQL Playground: http://localhost:4000/graphql
```

#### Frontend Setup (Manual)

```bash
cd client
npm install

# Start development server
npm run dev         # Runs on http://localhost:3000

# Build for production
npm run build

# Run tests
npm run test
```

### Available Scripts

#### Root Level Scripts (New! 🎉)

#### Root Level Scripts (New! 🎉)

| Script                 | Command                    | Description                      |
| ---------------------- | -------------------------- | -------------------------------- |
| dev                    | `concurrently ...`         | Run both client and server       |
| dev:server             | `cd server && yarn serve`  | Run server only                  |
| dev:client             | `cd client && npm run dev` | Run client only                  |
| build                  | Both build scripts         | Build both projects              |
| start                  | Both start scripts         | Start production builds          |
| install:all            | Install in both dirs       | Install all dependencies         |
| prisma:gen             | `cd server && yarn ...`    | Generate Prisma Client           |
| test                   | Both test scripts          | Run all tests                    |
| **Version Management** |                            |                                  |
| version:patch          | `npm version patch`        | Bump patch version (1.0.0→1.0.1) |
| version:minor          | `npm version minor`        | Bump minor version (1.0.0→1.1.0) |
| version:major          | `npm version major`        | Bump major version (1.0.0→2.0.0) |
| version:sync           | Sync versions              | Sync version to client & server  |
| release:patch          | Version + commit + tag     | Full patch release workflow      |
| release:minor          | Version + commit + tag     | Full minor release workflow      |
| release:major          | Version + commit + tag     | Full major release workflow      |
| push                   | `git push`                 | Push current branch              |
| push:tags              | `git push --tags`          | Push branch and tags             |
| changelog              | Generate CHANGELOG.md      | Update changelog                 |

#### Server Scripts

| Script     | Command                           | Description                 |
| ---------- | --------------------------------- | --------------------------- |
| serve      | `nodemon --exec ts-node index.ts` | Development with hot reload |
| build      | `tsc && copyfiles`                | Compile TypeScript          |
| start      | `node dist/index.js`              | Run production build        |
| prisma:gen | `prisma generate`                 | Generate Prisma Client      |
| release    | `standard-version`                | Version bump and changelog  |

#### Client Scripts

| Script    | Command                | Description           |
| --------- | ---------------------- | --------------------- |
| dev       | `vite --port 3000`     | Start dev server      |
| build     | `tsc && vite build`    | Production build      |
| preview   | `vite preview`         | Preview build locally |
| test      | `vitest`               | Run unit tests        |
| lint      | `eslint`               | Lint TypeScript files |
| pwa-icons | `pwa-assets-generator` | Generate PWA icons    |

## CI/CD Pipeline (New! 🚀)

### GitHub Actions Workflows

The project now includes automated CI/CD workflows:

#### 1. CI/CD Pipeline (`.github/workflows/ci-cd.yml`)

**Triggers:**

- Push to `main` or `mathub-vite` branches
- Pull requests
- Manual dispatch

**Features:**

- Tests client (lint, test, build)
- Tests server (build, Prisma generation)
- Reports overall build status
- Runs on every commit

#### 2. Docker Build and Push (`.github/workflows/docker-build-push.yml`)

**Triggers:**

- Push to main branches
- Version tags (`v*.*.*`)
- Manual workflow dispatch

**Features:**

- Multi-platform builds (linux/amd64, linux/arm64)
- Pushes to GitHub Container Registry (ghcr.io)
- Automatic image tagging:
  - `latest` - Latest main branch
  - `v1.0.0` - Semantic versions
  - `mathub-vite` - Branch names
  - `mathub-vite-abc1234` - Branch + SHA
- Build cache optimization
- Only pushes on non-PR events

**Usage:**

```bash
# Pull from GitHub Container Registry
docker pull ghcr.io/hareeshbabu82ns/mathub:latest

# Run the container
docker run -d -p 4000:4000 \
  -e MONGO_URI="mongodb+srv://..." \
  -e MONGO_DATA_BASE_NAME="mathub" \
  -e DATABASE_URL="mongodb+srv://..." \
  ghcr.io/hareeshbabu82ns/mathub:latest
```

### Workflow Files

- `.github/workflows/ci-cd.yml` - Continuous integration
- `.github/workflows/docker-build-push.yml` - Container builds
- `.github/workflows/README.md` - Workflow documentation

## Docker Deployment

### Multi-stage Build

```dockerfile
# Stage 1: Build Server
FROM node:22 AS builder
WORKDIR /usr/src/app
COPY server/package.json server/yarn.lock ./
RUN yarn install
COPY server/ .
RUN yarn prisma generate && yarn build

# Stage 2: Build Client
FROM node:22 AS ui-builder
WORKDIR /usr/src/app
COPY client/package.json client/package-lock.json ./
RUN npm install
COPY client/ .
RUN npm run build

# Stage 3: Production
FROM node:22-alpine
# Copy built assets and run
```

### Local Docker Build

```bash
# Build the image
docker build -t mathub:local .

# Build multi-platform
docker buildx build --platform linux/amd64,linux/arm64 -t mathub:local .

# Run locally
docker run -p 4000:4000 \
  -e MONGO_URI="your_uri" \
  -e MONGO_DATA_BASE_NAME="mathub" \
  -e DATABASE_URL="your_uri" \
  mathub:local
```

### Environment Variables

- `MONGO_URI`: MongoDB connection string
- `MONGO_DATA_BASE_NAME`: Database name
- `DATABASE_URL`: Prisma connection (same as MONGO_URI)
- `PORT`: Server port (default: 4000)

## Testing Strategy

### Current Test Coverage

- **Client**: Vitest configured but minimal tests
- **Server**: No tests currently
- **Utils**: Some unit tests for utilities
  - `abacus_utils.test.js`
  - Tests in legacy client

### Recommended Testing Approach

1. **Unit Tests**: Vitest for utilities and pure functions
2. **Component Tests**: React Testing Library
3. **Integration Tests**: GraphQL operations
4. **E2E Tests**: Playwright or Cypress (not implemented)

## Security Considerations

### Current Implementation

1. **CORS**: Restricted to localhost:3000
2. **Environment Variables**: Secrets in .env files
3. **Input Validation**: Zod schemas for forms
4. **MongoDB**: Connection via Prisma with parameterized queries

### Recommendations

1. ✅ Implement authentication (JWT or OAuth)
2. ✅ Add rate limiting to API endpoints
3. ✅ Validate and sanitize all user inputs
4. ✅ Use HTTPS in production
5. ✅ Implement proper error handling (no stack traces to client)
6. ✅ Add request logging and monitoring

## Performance Optimization

### Current Optimizations

- Vite for fast builds and HMR
- Code splitting with React Router
- PWA caching strategies
- Lazy loading (potential)

### Recommendations

1. Implement React.lazy for route-based code splitting
2. Add virtualization for long lists (react-window)
3. Optimize images (WebP format, lazy loading)
4. Implement GraphQL query batching
5. Add Redis caching layer for MongoDB queries
6. Use React.memo for expensive components

## Accessibility (a11y)

### Current Status

- Radix UI components (accessible by default)
- Semantic HTML structure
- Keyboard navigation support (Radix)

### Recommendations

1. Add ARIA labels to custom components
2. Test with screen readers
3. Ensure color contrast ratios (WCAG AA)
4. Add focus indicators
5. Support keyboard-only navigation
6. Add skip links for navigation

## Monitoring and Logging

### Current Implementation

- Console.log statements in server
- Browser DevTools for client debugging

### Recommendations

1. Add structured logging (Winston, Pino)
2. Error tracking (Sentry, LogRocket)
3. Performance monitoring (Web Vitals)
4. GraphQL query logging
5. Database query performance tracking
6. User analytics (privacy-focused)

## Enhancement Roadmap

### Short-term (1-3 months)

1. ✅ Complete Arithmetic Test implementation
2. ✅ Add user authentication
3. ✅ Implement test history pagination
4. ✅ Add export functionality (PDF/CSV)
5. ✅ Improve error handling and user feedback
6. ✅ Add comprehensive unit tests

### Medium-term (3-6 months)

1. ✅ User profiles and progress tracking
2. ✅ Leaderboards and social features
3. ✅ Additional test types (fractions, decimals)
4. ✅ Adaptive difficulty based on performance
5. ✅ Parent/Teacher dashboard
6. ✅ Mobile app versions (React Native)

### Long-term (6-12 months)

1. ✅ Gamification elements (badges, achievements)
2. ✅ Multi-language support (i18n)
3. ✅ AI-powered personalized learning paths
4. ✅ Collaborative features (group tests)
5. ✅ Integration with educational platforms
6. ✅ Advanced analytics and insights

## Dependencies Analysis

### Critical Dependencies

- **React**: UI framework
- **Apollo Client**: GraphQL client
- **Express**: Web server
- **Prisma**: Database ORM
- **Radix UI**: Accessible components
- **Tailwind CSS**: Styling

### Potential Upgrades

- Node.js: Consider upgrading to v20 LTS
- React: Stable on v18 (consider v19 when stable)
- Prisma: Keep updated for bug fixes
- Vite: Monitor for v6 release

## Known Issues and Limitations

### Current Issues

1. Arithmetic test module incomplete
2. No authentication system
3. Limited test coverage
4. No error boundary implementation
5. CORS only configured for localhost

### Technical Debt

1. Legacy client folder should be archived
2. Some test files in legacy format (.test.js)
3. Inconsistent error handling
4. Missing API documentation
5. No CI/CD pipeline

## Contributing Guidelines

### Code Style

- TypeScript for new code
- Prettier for formatting
- ESLint for linting
- Follow existing patterns

### Pull Request Process

1. Create feature branch from `mathub-vite`
2. Write tests for new features
3. Update documentation
4. Request code review
5. Squash commits before merge

## Conclusion

MathHub is a well-architected educational application with modern tooling and a solid foundation. The use of TypeScript throughout, PWA capabilities, and GraphQL API demonstrates thoughtful technical decisions. The monorepo structure with clear separation between client and server enables independent scaling and deployment.

**Key Strengths:**

- Modern tech stack (React, Vite, TypeScript, GraphQL)
- Progressive Web App capabilities
- Accessible UI components (Radix UI)
- Type-safe backend with Prisma
- Clear code organization

**Areas for Improvement:**

- Authentication and authorization
- Comprehensive testing
- Production deployment configuration
- Monitoring and logging
- API documentation

The project is well-positioned for growth and can be enhanced with the recommended improvements outlined in this document.

---

**Generated**: November 1, 2025  
**Yarn Version**: 1.22.22 ✅  
**Node Version**: 18.19.1  
**Branch**: mathub-vite  
**Repository**: hareeshbabu82ns/mathub
