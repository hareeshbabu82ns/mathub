# MathHub Architecture Diagrams

This document contains visual representations of the MathHub architecture.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           Client Browser                             │
│                      (React 18 + TypeScript)                         │
└────────────────────────────────┬────────────────────────────────────┘
                                 │
                                 │ HTTP/HTTPS
                                 │ REST API
                                 │
┌────────────────────────────────▼────────────────────────────────────┐
│                     Reverse Proxy (Optional)                         │
│                    Nginx / Caddy / Traefik                           │
│                                                                       │
│  • SSL/TLS Termination                                               │
│  • Load Balancing                                                    │
│  • Static Asset Serving                                              │
│  • Rate Limiting                                                     │
└────────────────────────────────┬────────────────────────────────────┘
                                 │
                                 │
┌────────────────────────────────▼────────────────────────────────────┐
│                        Docker Container                              │
│                         (mathub:latest)                              │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │              Express.js Server (Port 4000)                  │    │
│  │                                                             │    │
│  │  Routes:                                                    │    │
│  │  • GET    /api/tests                                       │    │
│  │  • POST   /api/tests                                       │    │
│  │  • PUT    /api/tests/:id                                   │    │
│  │  • DELETE /api/tests/:id                                   │    │
│  │  • GET    /api/test-settings/:type                         │    │
│  │  • POST   /api/test-settings                               │    │
│  │  • POST   /api/pushNotifications/subscribe                 │    │
│  │  • POST   /api/pushNotifications/unsubscribe               │    │
│  └──────────────────────┬──────────────────────────────────────┘    │
│                         │                                            │
│                         │ Prisma ORM                                 │
│                         │                                            │
│  ┌──────────────────────▼──────────────────────────────────────┐    │
│  │                SQLite Database                              │    │
│  │               /data/mathub.db                               │    │
│  │                                                             │    │
│  │  Tables:                                                    │    │
│  │  • Test (id, type, results, createdAt)                     │    │
│  │  • TestSetting (id, type, settings)                        │    │
│  │  • PushSubscription (id, endpoint, keys)                   │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                       │
└─────────────────────────────────────────────────────────────────────┘
         │
         │ Volume Mount
         ▼
┌──────────────────────────┐
│  Docker Volume           │
│  mathub-data:/data       │
│                          │
│  • mathub.db            │
│  • mathub.db-journal    │
│  • Persistent storage   │
└──────────────────────────┘
```

## Development Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        Local Development                              │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────┐         ┌──────────────────────────────┐
│       Client (Port 3000)     │         │       Server (Port 4000)     │
│                              │         │                              │
│  • Vite Dev Server          │◄───────►│  • Express.js                │
│  • Hot Module Reload        │  Proxy  │  • tsx watch (hot reload)    │
│  • React Fast Refresh       │  /api/* │  • TypeScript                │
│  • TanStack Query DevTools  │         │  • Prisma Client             │
└──────────────────────────────┘         └────────────┬─────────────────┘
                                                      │
                                                      │
                                          ┌───────────▼──────────────┐
                                          │   Prisma Studio          │
                                          │   (Port 5555)            │
                                          │                          │
                                          │   • Visual DB Editor     │
                                          │   • Query Builder        │
                                          │   • Schema Viewer        │
                                          └───────────┬──────────────┘
                                                      │
                                                      │
                                          ┌───────────▼──────────────┐
                                          │  SQLite Database         │
                                          │  server/prisma/dev.db    │
                                          └──────────────────────────┘
```

## Docker Multi-Stage Build

```
┌──────────────────────────────────────────────────────────────────────┐
│                      Dockerfile Build Process                         │
└──────────────────────────────────────────────────────────────────────┘

Stage 1: Server Builder                  Stage 2: UI Builder
┌─────────────────────────┐              ┌─────────────────────────┐
│  FROM node:20-alpine    │              │  FROM node:20-alpine    │
│                         │              │                         │
│  1. Copy server files   │              │  1. Copy client files   │
│  2. npm ci              │              │  2. npm ci              │
│  3. prisma generate     │              │  3. vite build          │
│  4. npm run build       │              │                         │
│                         │              │  Output: dist/          │
│  Output: dist/          │              │  • index.html           │
│  • Compiled JS          │              │  • assets/              │
│  • node_modules/        │              │  • manifest files       │
└─────────────────────────┘              └─────────────────────────┘
            │                                        │
            └────────────────┬───────────────────────┘
                             │
                             ▼
              ┌──────────────────────────────────┐
              │   Stage 3: Final Image           │
              │   FROM node:20-alpine            │
              │                                  │
              │  1. Create app user (uid 1000)  │
              │  2. Copy server dist/            │
              │  3. Copy client dist/            │
              │  4. Copy node_modules/           │
              │  5. Set up /data volume          │
              │  6. Run migrations on start      │
              │  7. Start Express server         │
              │                                  │
              │  Final size: ~300-400 MB         │
              └──────────────────────────────────┘
```

## CI/CD Pipeline

```
┌──────────────────────────────────────────────────────────────────────┐
│                           GitHub Events                               │
└───────────────────┬──────────────────────────────────────────────────┘
                    │
        ┌───────────┼───────────┐
        │           │           │
        ▼           ▼           ▼
  ┌─────────┐ ┌─────────┐ ┌─────────┐
  │  Push   │ │   Tag   │ │ Manual  │
  │ to next │ │ v*.*.* │ │ Trigger │
  └────┬────┘ └────┬────┘ └────┬────┘
       │           │           │
       ▼           ▼           ▼
┌──────────────────────────────────────────────────────────────────────┐
│                       GitHub Actions Workflows                        │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  CI/CD (ci-cd.yml)                                          │    │
│  │  • Install dependencies                                     │    │
│  │  • Run Prisma generate                                      │    │
│  │  • Build server TypeScript                                  │    │
│  │  • Build client Vite                                        │    │
│  │  • Run tests                                                │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Docker Build & Push (docker-build-push.yml)                │    │
│  │  • Set up Docker Buildx                                     │    │
│  │  • Login to GitHub Container Registry                       │    │
│  │  • Build for linux/amd64                                    │    │
│  │  • Build for linux/arm64                                    │    │
│  │  • Push images with tags: latest, version                   │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Deploy (deploy.yml)                                        │    │
│  │  • Pull latest Docker image                                 │    │
│  │  • SSH to production server                                 │    │
│  │  • Backup database                                          │    │
│  │  • Stop old container                                       │    │
│  │  • Start new container                                      │    │
│  │  • Verify health check                                      │    │
│  │  • Send Slack notification                                  │    │
│  └─────────────────────────────────────────────────────────────┘    │
└───────────────────────────────┬───────────────────────────────────────┘
                                │
                                ▼
                    ┌───────────────────────┐
                    │  GitHub Container     │
                    │  Registry (ghcr.io)   │
                    │                       │
                    │  Images:              │
                    │  • :latest            │
                    │  • :v1.0.0            │
                    │  • :sha-abcd123       │
                    └───────┬───────────────┘
                            │
                            ▼
                ┌───────────────────────────┐
                │  Production Server        │
                │                           │
                │  docker pull + restart    │
                └───────────────────────────┘
```

## Data Flow - Create Test

```
┌──────────────┐
│  User Action │  Click "Start Test"
└──────┬───────┘
       │
       ▼
┌────────────────────────────────────────────────────────┐
│  Client (React)                                        │
│                                                        │
│  1. User submits test form                            │
│  2. TanStack Query mutation triggered                 │
│  3. Axios POST to /api/tests                          │
└────────────────────────┬───────────────────────────────┘
                         │
                         │ HTTP POST
                         │ JSON payload
                         ▼
┌────────────────────────────────────────────────────────┐
│  Server (Express.js)                                   │
│                                                        │
│  1. Route: POST /api/tests                            │
│  2. Extract body data                                 │
│  3. Call Prisma Client                                │
└────────────────────────┬───────────────────────────────┘
                         │
                         │ Prisma query
                         ▼
┌────────────────────────────────────────────────────────┐
│  Prisma ORM                                            │
│                                                        │
│  1. Validate data                                     │
│  2. Generate SQL                                      │
│  3. Execute INSERT                                    │
└────────────────────────┬───────────────────────────────┘
                         │
                         │ SQL INSERT
                         ▼
┌────────────────────────────────────────────────────────┐
│  SQLite Database                                       │
│                                                        │
│  INSERT INTO Test (id, type, results, createdAt)      │
│  VALUES (uuid, 'arithmetic', '{"score": 10}', now)    │
└────────────────────────┬───────────────────────────────┘
                         │
                         │ Return inserted row
                         ▼
┌────────────────────────────────────────────────────────┐
│  Server Response                                       │
│                                                        │
│  HTTP 201 Created                                     │
│  { id, type, results, createdAt }                     │
└────────────────────────┬───────────────────────────────┘
                         │
                         │ JSON response
                         ▼
┌────────────────────────────────────────────────────────┐
│  Client (React)                                        │
│                                                        │
│  1. Receive response                                  │
│  2. TanStack Query invalidates cache                  │
│  3. Refetch tests list                                │
│  4. Update UI with new test                           │
└────────────────────────────────────────────────────────┘
```

## Deployment Flow

```
┌─────────────────┐
│  Developer      │  git tag v1.0.0 && git push origin v1.0.0
└────────┬────────┘
         │
         ▼
┌──────────────────────────────────────────────────────────┐
│  GitHub Actions                                          │
│                                                          │
│  Step 1: Build Docker Image                             │
│  ┌────────────────────────────────────────────────┐     │
│  │  • Multi-stage build                           │     │
│  │  • Build server (TypeScript → JavaScript)      │     │
│  │  • Build client (Vite → static files)          │     │
│  │  • Combine in final Alpine image               │     │
│  └────────────────────────────────────────────────┘     │
│                                                          │
│  Step 2: Push to Registry                               │
│  ┌────────────────────────────────────────────────┐     │
│  │  • Tag with version (v1.0.0)                   │     │
│  │  • Tag with latest                             │     │
│  │  • Push to ghcr.io                             │     │
│  └────────────────────────────────────────────────┘     │
│                                                          │
│  Step 3: Deploy                                         │
│  ┌────────────────────────────────────────────────┐     │
│  │  • SSH to production server                    │     │
│  │  • Backup database                             │     │
│  │  • Pull new image                              │     │
│  │  • Update docker-compose.yml                   │     │
│  │  • docker-compose down                         │     │
│  │  • docker-compose up -d                        │     │
│  │  • Wait for health check                       │     │
│  │  • Verify deployment                           │     │
│  └────────────────────────────────────────────────┘     │
└───────────────────────────┬──────────────────────────────┘
                            │
                            ▼
                  ┌─────────────────────┐
                  │  Production Server  │
                  │                     │
                  │  • New version      │
                  │  • Database intact  │
                  │  • Zero downtime    │
                  └─────────────────────┘
```

## Monitoring and Logging

```
┌─────────────────────────────────────────────────────────────────┐
│                      Production Container                        │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐     │
│  │  Application Logs                                      │     │
│  │  • Express request logs                                │     │
│  │  • Prisma query logs (if enabled)                      │     │
│  │  • Application errors                                  │     │
│  │  • Custom debug logs                                   │     │
│  └────────────────┬───────────────────────────────────────┘     │
│                   │                                              │
│                   │ stdout/stderr                                │
└───────────────────┼──────────────────────────────────────────────┘
                    │
                    ▼
         ┌──────────────────────────┐
         │  Docker Logs             │
         │  docker logs mathub      │
         └────────┬─────────────────┘
                  │
                  │
     ┌────────────┼─────────────┐
     │            │             │
     ▼            ▼             ▼
┌─────────┐ ┌─────────┐ ┌──────────┐
│ Stdout  │ │  File   │ │  Syslog  │
│ Console │ │ Logging │ │ Forward  │
└─────────┘ └─────────┘ └──────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │  Log Aggregation     │
                  │  • Loki              │
                  │  • ELK Stack         │
                  │  • CloudWatch        │
                  └──────────────────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │  Monitoring Tools    │
                  │  • Grafana           │
                  │  • Netdata           │
                  │  • Prometheus        │
                  └──────────────────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │  Alerting            │
                  │  • Slack             │
                  │  • Email             │
                  │  • PagerDuty         │
                  └──────────────────────┘
```

## Backup and Recovery

```
┌────────────────────────────────────────────────────────────────┐
│                       Production System                         │
│                                                                 │
│  ┌──────────────────────────────────────────────────────┐      │
│  │  Docker Container                                    │      │
│  │  ┌────────────────────────────────────────────┐     │      │
│  │  │  /data/mathub.db (SQLite)                  │     │      │
│  │  └────────────────────────────────────────────┘     │      │
│  └──────────────┬───────────────────────────────────────┘      │
└─────────────────┼────────────────────────────────────────────────┘
                  │
                  │ Volume Mount
                  ▼
       ┌──────────────────────────┐
       │  Docker Volume           │
       │  mathub-data:/data       │
       └────────┬─────────────────┘
                │
                │
     ┌──────────┼───────────┐
     │          │           │
     ▼          ▼           ▼
┌─────────┐ ┌────────┐ ┌─────────┐
│ Cron    │ │Manual  │ │Pre-     │
│Job      │ │Backup  │ │Deploy   │
│Daily 2AM│ │On      │ │Auto     │
│         │ │Demand  │ │Backup   │
└────┬────┘ └───┬────┘ └────┬────┘
     │          │           │
     │          │           │
     └──────────┼───────────┘
                │
                ▼
     ┌─────────────────────────┐
     │  Backup Script          │
     │  1. docker cp db        │
     │  2. gzip compress       │
     │  3. timestamp filename  │
     │  4. cleanup old         │
     └────────┬────────────────┘
              │
              ▼
     ┌──────────────────────────────┐
     │  Local Backup Storage        │
     │  /opt/mathub/backups/        │
     │  • mathub-20250101.db.gz    │
     │  • mathub-20250102.db.gz    │
     │  • (retain 30 days)          │
     └────────┬─────────────────────┘
              │
              │ rsync / rclone
              ▼
     ┌──────────────────────────────┐
     │  Offsite Storage             │
     │  • Remote server             │
     │  • AWS S3                    │
     │  • Google Cloud Storage      │
     │  • Azure Blob Storage        │
     └──────────────────────────────┘
              │
              │ Disaster Recovery
              ▼
     ┌──────────────────────────────┐
     │  Recovery Process            │
     │  1. Download backup          │
     │  2. Decompress               │
     │  3. docker cp to container   │
     │  4. Restart container        │
     │  5. Verify data integrity    │
     └──────────────────────────────┘
```

## Scaling Options

### Horizontal Scaling (Multiple Instances)

```
                    ┌────────────────────┐
                    │  Load Balancer     │
                    │  (Nginx / HAProxy) │
                    └───────┬────────────┘
                            │
           ┌────────────────┼────────────────┐
           │                │                │
           ▼                ▼                ▼
    ┌────────────┐   ┌────────────┐   ┌────────────┐
    │ MathHub 1  │   │ MathHub 2  │   │ MathHub 3  │
    │ :4001      │   │ :4002      │   │ :4003      │
    └─────┬──────┘   └─────┬──────┘   └─────┬──────┘
          │                │                │
          └────────────────┼────────────────┘
                           │
                           ▼
                  ┌─────────────────┐
                  │  Shared Volume  │
                  │  mathub-data    │
                  │                 │
                  │  ⚠️ SQLite      │
                  │  Write locks!   │
                  │                 │
                  │  Consider:      │
                  │  • PostgreSQL   │
                  │  • MySQL        │
                  └─────────────────┘
```

**Note**: SQLite has limitations with concurrent writes. For true horizontal scaling, migrate to PostgreSQL or MySQL.

### Vertical Scaling

```
┌──────────────────────────────────────────────────┐
│  Increase Container Resources                    │
│                                                  │
│  docker-compose.yml:                            │
│    deploy:                                       │
│      resources:                                  │
│        limits:                                   │
│          cpus: '2.0'      # More CPU            │
│          memory: 4G       # More RAM            │
│        reservations:                             │
│          cpus: '1.0'                            │
│          memory: 2G                             │
└──────────────────────────────────────────────────┘
```

---

**Related Documentation**:

- [README.md](./README.md) - Project overview
- [DOCKER.md](./DOCKER.md) - Docker deployment
- [GUIDE.md](./GUIDE.md) - Master navigation guide
- [DEPLOYMENT_SCENARIOS.md](./DEPLOYMENT_SCENARIOS.md) - Deployment scenarios

---

**Last Updated**: January 2025  
**Version**: 1.0.0
