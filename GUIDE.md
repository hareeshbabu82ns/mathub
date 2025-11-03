# MathHub - Complete Setup and Deployment Guide

> **Quick Navigation**: This is the master guide. Jump to specific sections based on your needs.

## 📋 Document Structure

This project has comprehensive documentation organized by purpose:

1. **[README.md](./README.md)** - Main project overview and quick start
2. **[DOCKER.md](./DOCKER.md)** - Complete Docker deployment guide
3. **[DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)** - Step-by-step deployment verification
4. **[DEPLOYMENT_SCENARIOS.md](./DEPLOYMENT_SCENARIOS.md)** - Common deployment scenarios with solutions
5. **[MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)** - Migrating logic from legacy codebase
6. **This Document** - Overview and navigation helper

---

## 🎯 Choose Your Path

### I Want To...

#### Start Development Locally

👉 **Go to**: [README.md - Development](./README.md#development)

- Install dependencies
- Start dev servers
- Access Prisma Studio

#### Deploy to Production (First Time)

👉 **Go to**: [DEPLOYMENT_SCENARIOS.md - Scenario 1](./DEPLOYMENT_SCENARIOS.md#scenario-1-first-time-production-deployment)

- Server preparation
- GitHub Actions setup
- First deployment
- Verification

#### Update Existing Deployment

👉 **Go to**: [DEPLOYMENT_SCENARIOS.md - Scenario 2](./DEPLOYMENT_SCENARIOS.md#scenario-2-update-to-new-version)

- Version management
- Automated deployment
- Monitoring updates

#### Setup Docker Environment

👉 **Go to**: [DOCKER.md](./DOCKER.md)

- Docker installation
- Docker Compose configuration
- Multi-stage builds
- Volume management

#### Verify Production Readiness

👉 **Go to**: [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)

- Pre-deployment checks
- Server configuration
- Security verification
- Post-deployment monitoring

#### Migrate Legacy Features

👉 **Go to**: [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)

- Porting business logic
- Converting GraphQL to REST
- Using TanStack Query
- Component migration

#### Troubleshoot Issues

👉 **Go to**:

- [DOCKER.md - Troubleshooting](./DOCKER.md#troubleshooting)
- [DEPLOYMENT_SCENARIOS.md - Scenario 10](./DEPLOYMENT_SCENARIOS.md#scenario-10-disaster-recovery)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Client (Port 3000)                    │
│  React 18 + TypeScript + Vite + TanStack Query          │
│  shadcn/ui + Tailwind CSS v3 + React Router v6          │
└────────────────────┬────────────────────────────────────┘
                     │ REST API (Axios)
                     │ TanStack Query for caching
                     ↓
┌─────────────────────────────────────────────────────────┐
│                    Server (Port 4000)                    │
│      Express.js + TypeScript + Prisma ORM               │
│      REST endpoints for Tests, Settings, Notifications  │
└────────────────────┬────────────────────────────────────┘
                     │ Prisma Client
                     ↓
┌─────────────────────────────────────────────────────────┐
│                   Database (SQLite)                      │
│      File: /data/mathub.db (in Docker container)        │
│      Tables: Test, TestSetting, PushSubscription        │
└─────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start Matrix

| Environment     | Command                                       | Port       | Purpose                |
| --------------- | --------------------------------------------- | ---------- | ---------------------- |
| **Development** |                                               |            |                        |
| Client Dev      | `cd client && npm run dev`                    | 3000       | Hot reload React app   |
| Server Dev      | `cd server && npm run dev`                    | 4000       | Hot reload Express API |
| Database UI     | `cd server && npm run prisma:studio`          | 5555       | Prisma Studio GUI      |
| Both Servers    | `npm run dev` (from root)                     | 3000, 4000 | Concurrent dev mode    |
| **Docker**      |                                               |            |                        |
| Dev Mode        | `docker-compose -f docker-compose.dev.yml up` | 3000, 4000 | Containerized dev      |
| Production      | `docker-compose up -d`                        | 4000       | Production container   |
| Build           | `docker build -t mathub:latest .`             | -          | Create Docker image    |
| **Database**    |                                               |            |                        |
| Generate Client | `cd server && npm run prisma:generate`        | -          | Update Prisma types    |
| Run Migration   | `cd server && npm run prisma:migrate`         | -          | Apply schema changes   |
| View Status     | `cd server && npm run prisma:migrate status`  | -          | Check migrations       |

---

## 📦 Technology Stack

### Frontend (`/client`)

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 7
- **UI Components**: shadcn/ui (Radix UI primitives)
- **Styling**: Tailwind CSS v3
- **Routing**: React Router DOM v6
- **State Management**: TanStack Query (React Query v5)
- **HTTP Client**: Axios
- **Icons**: Lucide React

### Backend (`/server`)

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js 4
- **Database**: SQLite with Prisma ORM 5
- **API Style**: RESTful JSON
- **Validation**: (To be added: Zod)

### DevOps

- **Containerization**: Docker with multi-stage builds
- **Orchestration**: Docker Compose
- **CI/CD**: GitHub Actions
- **Registry**: GitHub Container Registry (ghcr.io)
- **Architectures**: linux/amd64, linux/arm64

---

## 🗂️ Project Structure

```
mathub/
├── 📄 README.md                    # Main documentation
├── 📄 DOCKER.md                    # Docker deployment guide
├── 📄 DEPLOYMENT_CHECKLIST.md      # Deployment verification
├── 📄 DEPLOYMENT_SCENARIOS.md      # Common scenarios
├── 📄 MIGRATION_GUIDE.md           # Legacy migration help
├── 📄 GUIDE.md                     # This file
│
├── 📁 client/                      # React Vite Frontend
│   ├── src/
│   │   ├── api/                   # TanStack Query hooks
│   │   ├── components/            # React components
│   │   │   └── ui/                # shadcn/ui components
│   │   ├── hooks/                 # Custom hooks
│   │   ├── lib/                   # Utils and helpers
│   │   ├── pages/                 # Page components
│   │   └── types/                 # TypeScript definitions
│   ├── components.json            # shadcn/ui config
│   └── vite.config.ts             # Vite + proxy config
│
├── 📁 server/                      # Express Backend
│   ├── src/
│   │   ├── routes/                # REST API routes
│   │   ├── lib/                   # Utilities
│   │   └── types/                 # TypeScript definitions
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   └── migrations/            # Migration history
│   └── tsconfig.json
│
├── 📁 legacy/                      # Original Implementation
│   ├── client/                    # Vite React (old)
│   ├── client-legacy/             # CRA React (oldest)
│   └── server/                    # GraphQL server (old)
│
├── 📁 .github/
│   ├── copilot-instructions.md    # AI assistant context
│   └── workflows/
│       ├── ci-cd.yml              # Build and test
│       ├── docker-build-push.yml  # Container builds
│       └── deploy.yml             # Automated deployment
│
├── 🐳 Dockerfile                   # Multi-stage production build
├── 🐳 docker-compose.yml           # Production compose
├── 🐳 docker-compose.dev.yml       # Development compose
└── 🐳 .dockerignore               # Docker exclusions
```

---

## 🔑 Key Features

### Current (Implemented)

- ✅ Full-stack TypeScript
- ✅ REST API with Express
- ✅ SQLite database with Prisma
- ✅ React SPA with Vite
- ✅ TanStack Query for data fetching
- ✅ shadcn/ui component library
- ✅ Docker deployment ready
- ✅ Multi-architecture builds
- ✅ Database migrations
- ✅ Basic CRUD operations

### In Progress (Migrating from Legacy)

- 🔄 Arithmetic test execution
- 🔄 Abacus test execution
- 🔄 Question generation algorithms
- 🔄 Timer components
- 🔄 Test results and analytics
- 🔄 Speech synthesis
- 🔄 Settings management UI

### Planned Enhancements

- 📋 Form validation with Zod
- 📋 Charts with Recharts
- 📋 PWA features
- 📋 Push notifications
- 📋 Dark mode persistence
- 📋 Export functionality
- 📋 User authentication

---

## 🔐 Security Considerations

### Development

- ✅ CORS enabled for localhost:3000
- ✅ Environment variables for secrets
- ⚠️ SQLite database file should not be committed

### Production

- ✅ Non-root Docker user (uid 1000)
- ✅ Alpine Linux base image (minimal attack surface)
- ✅ Health checks configured
- 📋 TODO: Rate limiting
- 📋 TODO: Input validation (Zod)
- 📋 TODO: HTTPS/SSL (via reverse proxy)
- 📋 TODO: Security headers
- 📋 TODO: Database encryption at rest

---

## 📊 Monitoring and Observability

### Available Now

- Docker health checks
- Container logs via `docker logs`
- Resource monitoring via `docker stats`
- Prisma Studio for database inspection

### Recommended Additions

- **Uptime Monitoring**: UptimeRobot, Pingdom
- **Error Tracking**: Sentry
- **Application Monitoring**: Netdata, Grafana
- **Log Aggregation**: Loki, ELK Stack
- **Alerts**: Slack, Discord, Email webhooks

---

## 🛠️ Common Commands Cheat Sheet

### Development

```bash
# Install all dependencies
npm run install:all

# Start development (both servers)
npm run dev

# Start client only
cd client && npm run dev

# Start server only
cd server && npm run dev

# Open Prisma Studio
cd server && npm run prisma:studio

# Add shadcn/ui component
cd client && npx shadcn@latest add button
```

### Database

```bash
# Generate Prisma Client
cd server && npm run prisma:generate

# Create migration
cd server && npm run prisma:migrate dev --name migration_name

# Apply migrations
cd server && npm run prisma:migrate deploy

# Reset database (dev only!)
cd server && npm run prisma:migrate reset

# View migration status
cd server && npm run prisma:migrate status
```

### Docker

```bash
# Build image
docker build -t mathub:latest .

# Run development
docker-compose -f docker-compose.dev.yml up

# Run production
docker-compose up -d

# View logs
docker logs -f mathub

# Stop and remove
docker-compose down

# Clean up
docker system prune -a --volumes
```

### Deployment

```bash
# Tag version
git tag v1.0.0
git push origin v1.0.0

# Manual GitHub Actions trigger
gh workflow run deploy.yml -f environment=production

# Backup database
docker cp mathub:/data/mathub.db backup-$(date +%Y%m%d).db

# Restore database
docker cp backup.db mathub:/data/mathub.db
docker restart mathub
```

---

## 🐛 Troubleshooting Quick Links

| Issue                      | Solution Document                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------ |
| Container won't start      | [DOCKER.md - Troubleshooting](./DOCKER.md#troubleshooting)                                       |
| Database connection failed | [DEPLOYMENT_SCENARIOS.md - Scenario 10](./DEPLOYMENT_SCENARIOS.md#scenario-10-disaster-recovery) |
| Prisma migration errors    | [DEPLOYMENT_SCENARIOS.md - Scenario 4](./DEPLOYMENT_SCENARIOS.md#scenario-4-database-migration)  |
| Build failures             | [DEPLOYMENT_CHECKLIST.md - Pre-Deployment](./DEPLOYMENT_CHECKLIST.md#pre-deployment)             |
| Port conflicts             | [DOCKER.md - Port Configuration](./DOCKER.md#port-configuration)                                 |
| API not responding         | [DEPLOYMENT_SCENARIOS.md - Troubleshooting](./DEPLOYMENT_SCENARIOS.md#troubleshooting-guide)     |
| Out of disk space          | [DOCKER.md - Maintenance](./DOCKER.md#maintenance)                                               |

---

## 📚 Learning Resources

### Official Documentation

- [TanStack Query](https://tanstack.com/query/latest) - Data fetching and caching
- [shadcn/ui](https://ui.shadcn.com) - Component library
- [Prisma](https://www.prisma.io/docs) - Database ORM
- [Vite](https://vitejs.dev) - Build tool
- [React Router](https://reactrouter.com) - Routing
- [Express.js](https://expressjs.com) - Web framework
- [Docker](https://docs.docker.com) - Containerization

### MathHub-Specific

- [Legacy Codebase](./legacy/) - Reference implementation
- [GitHub Copilot Instructions](./.github/copilot-instructions.md) - AI assistant context
- [Migration Guide](./MIGRATION_GUIDE.md) - Feature porting guide

---

## 🤝 Contributing

### Before You Start

1. Read [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)
2. Check [GitHub Copilot Instructions](./.github/copilot-instructions.md)
3. Review project structure in [README.md](./README.md)

### Development Workflow

1. Create feature branch from `next`
2. Implement changes following existing patterns
3. Test locally with `npm run dev`
4. Test Docker build
5. Create pull request to `next` branch
6. Wait for CI/CD checks to pass

### Code Style

- Use TypeScript for all new code
- Follow existing naming conventions
- Use functional React components
- Implement proper error handling
- Add JSDoc comments for complex logic

---

## 📞 Support and Resources

### Documentation Hierarchy

1. **Start Here**: [README.md](./README.md) - Project overview
2. **Deployment**: [DOCKER.md](./DOCKER.md) → [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)
3. **Scenarios**: [DEPLOYMENT_SCENARIOS.md](./DEPLOYMENT_SCENARIOS.md)
4. **Migration**: [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)
5. **This Guide**: Navigation and reference

### Quick Search

- **"How do I deploy?"** → [DEPLOYMENT_SCENARIOS.md](./DEPLOYMENT_SCENARIOS.md)
- **"How do I set up Docker?"** → [DOCKER.md](./DOCKER.md)
- **"How do I migrate features?"** → [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)
- **"Is my deployment ready?"** → [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)
- **"How does it work?"** → [README.md](./README.md)
- **"I'm stuck!"** → Search for your scenario or check troubleshooting sections

---

## 🎯 Current Status

### ✅ Completed

- Full project restructure (legacy preserved)
- Express TypeScript server with REST API
- Prisma SQLite database setup
- Vite React TypeScript client
- TanStack Query integration
- shadcn/ui infrastructure
- Docker multi-stage builds
- GitHub Actions CI/CD
- Comprehensive documentation

### 🔄 In Progress

- Migrating business logic from legacy
- Implementing test execution flows
- Porting utility functions and hooks

### 📋 Todo

- Complete arithmetic test features
- Complete abacus test features
- Add form validation
- Implement charts and analytics
- PWA enhancements
- User authentication (future)

---

## 🏁 Next Steps

### For New Developers

1. Read [README.md](./README.md)
2. Set up local development environment
3. Review [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)
4. Start migrating features from legacy

### For Deployment Engineers

1. Review [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)
2. Set up server following [DEPLOYMENT_SCENARIOS.md - Scenario 1](./DEPLOYMENT_SCENARIOS.md#scenario-1-first-time-production-deployment)
3. Configure GitHub Actions secrets
4. Test deployment in staging (if available)
5. Deploy to production

### For Operations Teams

1. Set up monitoring per [DEPLOYMENT_SCENARIOS.md - Scenario 8](./DEPLOYMENT_SCENARIOS.md#scenario-8-monitoring-and-alerting)
2. Configure automated backups per [DEPLOYMENT_SCENARIOS.md - Scenario 9](./DEPLOYMENT_SCENARIOS.md#scenario-9-database-backup-automation)
3. Review [DOCKER.md - Troubleshooting](./DOCKER.md#troubleshooting)
4. Practice disaster recovery per [DEPLOYMENT_SCENARIOS.md - Scenario 10](./DEPLOYMENT_SCENARIOS.md#scenario-10-disaster-recovery)

---

## 📝 Document Versions

| Document                | Last Updated | Version |
| ----------------------- | ------------ | ------- |
| README.md               | 2025-01      | 1.0.0   |
| DOCKER.md               | 2025-01      | 1.0.0   |
| DEPLOYMENT_CHECKLIST.md | 2025-01      | 1.0.0   |
| DEPLOYMENT_SCENARIOS.md | 2025-01      | 1.0.0   |
| MIGRATION_GUIDE.md      | 2024-12      | 1.0.0   |
| GUIDE.md (this file)    | 2025-01      | 1.0.0   |

---

**Happy Deploying! 🚀**

For questions or issues, refer to the specific documentation or check the troubleshooting sections.
