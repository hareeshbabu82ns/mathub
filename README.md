# MathHub - Fresh Stack Migration

![Docker Build](https://github.com/hareeshbabu82ns/mathub/actions/workflows/docker-build-push.yml/badge.svg?branch=next)
![CI/CD](https://github.com/hareeshbabu82ns/mathub/actions/workflows/ci-cd.yml/badge.svg?branch=next)
![Deploy](https://github.com/hareeshbabu82ns/mathub/actions/workflows/deploy.yml/badge.svg)

This is a fresh implementation of MathHub using modern technologies while preserving all logic from the legacy implementation.

## 🚀 Tech Stack

### Server

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: SQLite with Prisma ORM
- **API**: REST endpoints

### Client

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **State Management**: TanStack Query (React Query)
- **UI Library**: shadcn/ui (Radix UI + Tailwind CSS)
- **Routing**: React Router v6

## 📁 Project Structure

```
mathub/
├── client/           # React Vite frontend
│   ├── src/
│   │   ├── api/             # API client & queries
│   │   ├── components/      # React components
│   │   │   └── ui/          # shadcn/ui components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── lib/             # Utilities
│   │   ├── pages/           # Page components
│   │   └── types/           # TypeScript types
│   ├── components.json      # shadcn/ui config
│   └── vite.config.ts       # Vite configuration
│
├── server/           # Express backend
│   ├── src/
│   │   ├── routes/          # Express routes
│   │   ├── lib/             # Utilities
│   │   └── types/           # TypeScript types
│   ├── prisma/
│   │   └── schema.prisma    # Database schema
│   └── tsconfig.json        # TypeScript config
│
└── legacy/           # Original implementation (preserved)
    ├── client/              # Original Vite client
    ├── client-legacy/       # Original CRA client
    └── server/              # Original GraphQL server
```

## � Documentation

This project has comprehensive documentation organized by purpose:

| Document                                                   | Purpose                                         |
| ---------------------------------------------------------- | ----------------------------------------------- |
| **[GUIDE.md](./GUIDE.md)**                                 | 📍 Master navigation guide - Start here!        |
| **[README.md](./README.md)**                               | 📘 This file - Project overview and quick start |
| **[DOCKER.md](./DOCKER.md)**                               | 🐳 Complete Docker deployment guide             |
| **[DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)**   | ✅ Step-by-step deployment verification         |
| **[DEPLOYMENT_SCENARIOS.md](./DEPLOYMENT_SCENARIOS.md)**   | 🎯 Common scenarios with solutions              |
| **[MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)**             | 🔄 Migrating logic from legacy codebase         |
| **[DOCKER_UPDATE_SUMMARY.md](./DOCKER_UPDATE_SUMMARY.md)** | 📝 Recent Docker/CI updates summary             |

**Quick Links**:

- 🚀 **New to deployment?** → [DEPLOYMENT_SCENARIOS.md - Scenario 1](./DEPLOYMENT_SCENARIOS.md#scenario-1-first-time-production-deployment)
- 🐛 **Having issues?** → [DOCKER.md - Troubleshooting](./DOCKER.md#troubleshooting)
- 🔍 **Looking for something?** → [GUIDE.md](./GUIDE.md)

## �🛠️ Setup & Development

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose (optional, for containerized deployment)

### Installation

```bash
# Install all dependencies
npm run install:all

# Or install separately
cd server && npm install
cd client && npm install
```

### Database Setup

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations (creates database)
npm run prisma:migrate

# Open Prisma Studio (optional)
npm run prisma:studio
```

### Development

```bash
# Run both client and server concurrently
npm run dev

# Or run separately
npm run dev:server    # Server on http://localhost:4000
npm run dev:client    # Client on http://localhost:3000
```

### Production Build

```bash
# Build both
npm run build

# Run production
npm start
```

### Docker Deployment

```bash
# Using Docker Compose (recommended)
docker-compose up -d

# Or using Docker directly
docker build -t mathub:latest .
docker run -d -p 4000:4000 -v mathub-data:/data mathub:latest

# View logs
docker-compose logs -f
```

See [DOCKER.md](./DOCKER.md) for complete Docker deployment guide.

## 🔌 API Endpoints

### Tests

- `GET /api/tests` - Get all tests (optional `?type=ARITHMETIC|ABACUS`)
- `GET /api/tests/:id` - Get test by ID
- `POST /api/tests` - Create new test
- `PUT /api/tests/:id` - Update test
- `DELETE /api/tests/:id` - Delete test

### Test Settings

- `GET /api/test-settings` - Get all settings
- `GET /api/test-settings/:type` - Get setting by type
- `POST /api/test-settings` - Create/update setting
- `PUT /api/test-settings/:type` - Update setting
- `DELETE /api/test-settings/:type` - Delete setting

### Push Notifications

- `POST /api/push-notifications/subscribe` - Subscribe
- `DELETE /api/push-notifications/unsubscribe` - Unsubscribe
- `GET /api/push-notifications` - Get all subscriptions

## 🎯 Migration Status

### ✅ Completed

- [x] Fresh Express server with TypeScript
- [x] Prisma SQLite setup
- [x] REST API endpoints for Tests and Settings
- [x] Fresh Vite + React client
- [x] TanStack Query integration
- [x] Tailwind CSS + shadcn/ui setup
- [x] Basic routing and pages
- [x] API client with React Query hooks
- [x] Dashboard with test history

### 🚧 Pending (Logic Migration from Legacy)

- [ ] Arithmetic test logic and UI
- [ ] Abacus test logic and UI
- [ ] Question generation algorithms
- [ ] Timer and countdown functionality
- [ ] Answer validation logic
- [ ] Test summary and analytics
- [ ] Settings management UI
- [ ] Speech synthesis integration
- [ ] PWA functionality
- [ ] Push notifications implementation
- [ ] Theme provider (dark/light mode)
- [ ] Additional shadcn/ui components

## 📚 Key Features to Migrate

### From `legacy/client/src/`

- Arithmetic test configuration and execution
- Abacus test configuration and execution
- Question generation utilities (`lib/abacus_utils.ts`)
- Countdown timer hook (`hooks/CountDownTimer.ts`)
- Speech synthesis hook (`hooks/useSpeechSynthesis.tsx`)
- Test result visualizations (charts)
- Theme provider and mode toggle

### From `legacy/server/src/`

- Business logic utilities (if any beyond CRUD)
- Push notification handling
- Web push integration

## 🔄 Environment Variables

### Server (`.env`)

```
NODE_ENV=development
PORT=4000
DATABASE_URL="file:./dev.db"
```

### Client (`.env`)

```
VITE_API_URL=http://localhost:4000
```

## 📝 Scripts Reference

### Root Level

- `npm run dev` - Run both client and server
- `npm run build` - Build both for production
- `npm run install:all` - Install all dependencies
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio

### Server

- `npm run dev` - Development with hot reload
- `npm run build` - Build TypeScript
- `npm start` - Run production build
- `npm run prisma:generate` - Generate client
- `npm run prisma:migrate` - Run migrations
- `npm run prisma:studio` - Open studio

### Client

- `npm run dev` - Development server
- `npm run build` - Production build
- `npm run preview` - Preview production build

## 🎨 Adding shadcn/ui Components

```bash
cd client
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add input
# etc.
```

## � Deployment

### GitHub Actions Secrets

For automated deployment, configure these secrets in your GitHub repository:

**Deployment Secrets:**

- `DEPLOY_HOST` - Your server hostname or IP
- `DEPLOY_USER` - SSH username
- `DEPLOY_SSH_KEY` - Private SSH key for authentication
- `DEPLOY_PORT` - SSH port (default: 22)
- `DEPLOY_PATH` - Path on server (default: /opt/mathub)
- `SLACK_WEBHOOK` - (Optional) Slack webhook for notifications

**GitHub Container Registry:**

- Automatically configured via `GITHUB_TOKEN`

### Deployment Workflow

The deployment workflow can be triggered:

1. **Automatically**: On version tag push

   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

2. **Manually**: Via GitHub Actions UI
   - Go to Actions → Deploy to Server
   - Click "Run workflow"
   - Select environment (production/staging)

### Server Setup

On your deployment server:

1. Install Docker and Docker Compose
2. Create deployment directory:

   ```bash
   sudo mkdir -p /opt/mathub
   sudo chown $USER:$USER /opt/mathub
   cd /opt/mathub
   ```

3. Create `docker-compose.yml`:

   ```yaml
   services:
     mathub:
       image: ghcr.io/hareeshbabu82ns/mathub:latest
       container_name: mathub
       ports:
         - "4000:4000"
       volumes:
         - mathub-data:/data
       environment:
         - NODE_ENV=production
         - DATABASE_URL=file:/data/mathub.db
       restart: unless-stopped
       healthcheck:
         test: ["CMD", "curl", "-f", "http://localhost:4000/"]
         interval: 30s
         timeout: 10s
         retries: 3

   volumes:
     mathub-data:
   ```

4. Set up reverse proxy (Nginx/Caddy) if needed
5. Configure SSL/TLS certificates
6. Set up firewall rules

See [DOCKER.md](./DOCKER.md) for detailed deployment instructions.

## �📖 Documentation

- [TanStack Query Docs](https://tanstack.com/query/latest)
- [shadcn/ui Components](https://ui.shadcn.com)
- [Prisma Docs](https://www.prisma.io/docs)
- [Vite Docs](https://vitejs.dev)
- [Docker Deployment Guide](./DOCKER.md)
- [Migration Guide](./MIGRATION_GUIDE.md)

## 🤝 Contributing

When migrating logic from legacy:

1. Preserve all business logic
2. Maintain type safety
3. Update API calls to use TanStack Query
4. Use shadcn/ui components for consistency
5. Test thoroughly

## 📜 License

ISC

---

**Note**: The `legacy/` folder contains the original implementation for reference during migration. Do not modify files in `legacy/`.
