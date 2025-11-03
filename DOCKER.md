# Docker Deployment Guide

This guide explains how to build and deploy MathHub using Docker.

## Prerequisites

- Docker 20.10 or higher
- Docker Compose 2.0 or higher (optional, for compose files)

## Quick Start

### Production Deployment

#### Using Docker Compose (Recommended)

```bash
# Build and start the application
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the application
docker-compose down
```

#### Using Docker CLI

```bash
# Build the image
docker build -t mathub:latest .

# Run the container
docker run -d \
  --name mathub \
  -p 4000:4000 \
  -v mathub-data:/data \
  -e NODE_ENV=production \
  -e DATABASE_URL=file:/data/mathub.db \
  mathub:latest

# View logs
docker logs -f mathub

# Stop and remove
docker stop mathub
docker rm mathub
```

### Development with Docker

```bash
# Start development environment
docker-compose -f docker-compose.dev.yml up

# This will:
# - Mount source code for hot reload
# - Expose ports: 3000 (client), 4000 (server), 5555 (Prisma Studio)
# - Use a separate development database
```

## Multi-Architecture Builds

The GitHub workflow automatically builds for multiple architectures:

- linux/amd64 (x86_64)
- linux/arm64 (ARM v8, Apple Silicon, Raspberry Pi 4+)

### Manual Multi-Arch Build

```bash
# Create a buildx builder
docker buildx create --name mathub-builder --use

# Build for multiple platforms
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t mathub:latest \
  --push \
  .
```

## Image Details

### Multi-Stage Build Process

1. **Server Builder Stage**

   - Installs server dependencies
   - Generates Prisma client
   - Compiles TypeScript to JavaScript

2. **UI Builder Stage**

   - Installs client dependencies
   - Builds React application with Vite
   - Optimizes assets for production

3. **Final Stage**
   - Uses Alpine Linux for minimal size
   - Copies only production artifacts
   - Runs as non-root user for security
   - Exposes port 4000

### Image Size

- Approximate size: ~300-400 MB (compressed)
- Base image: node:22-alpine

## Environment Variables

| Variable       | Default                | Description          |
| -------------- | ---------------------- | -------------------- |
| `NODE_ENV`     | `production`           | Node environment     |
| `PORT`         | `4000`                 | Server port          |
| `DATABASE_URL` | `file:/data/mathub.db` | SQLite database path |

## Persistent Data

### SQLite Database

The SQLite database is stored in `/data/mathub.db` inside the container.

**Important**: Always mount a volume to `/data` to persist your database:

```bash
# Using named volume (recommended)
docker run -v mathub-data:/data mathub:latest

# Using bind mount (for backup/restore)
docker run -v /path/on/host:/data mathub:latest
```

### Backup Database

```bash
# Copy database from container
docker cp mathub:/data/mathub.db ./backup-$(date +%Y%m%d).db

# Or using docker-compose
docker-compose cp mathub:/data/mathub.db ./backup-$(date +%Y%m%d).db
```

### Restore Database

```bash
# Copy database to container
docker cp ./backup.db mathub:/data/mathub.db

# Restart container to apply
docker restart mathub
```

## Health Checks

The container includes a health check that verifies the server is responding:

```bash
# Check container health
docker inspect --format='{{.State.Health.Status}}' mathub

# View health check logs
docker inspect --format='{{range .State.Health.Log}}{{.Output}}{{end}}' mathub
```

## Networking

### Reverse Proxy Setup

#### Nginx

```nginx
server {
    listen 80;
    server_name mathub.example.com;

    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### Traefik (Docker Labels)

```yaml
services:
  mathub:
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.mathub.rule=Host(`mathub.example.com`)"
      - "traefik.http.routers.mathub.entrypoints=websecure"
      - "traefik.http.routers.mathub.tls.certresolver=letsencrypt"
      - "traefik.http.services.mathub.loadbalancer.server.port=4000"
```

## Docker Hub / GitHub Container Registry

### Pull Pre-built Image

```bash
# From GitHub Container Registry
docker pull ghcr.io/hareeshbabu82ns/mathub:latest

# Run it
docker run -d \
  -p 4000:4000 \
  -v mathub-data:/data \
  ghcr.io/hareeshbabu82ns/mathub:latest
```

### Tag Versions

Images are automatically tagged with:

- `latest` - Latest build from main branch
- `next` - Latest build from next branch
- `v1.0.0` - Semantic version tags
- `sha-<commit>` - Specific commit builds

## Troubleshooting

### Container Won't Start

```bash
# Check logs
docker logs mathub

# Check for port conflicts
sudo lsof -i :4000
```

### Database Issues

```bash
# Reset database (WARNING: Deletes all data)
docker-compose down -v
docker-compose up -d

# Access container shell
docker exec -it mathub sh

# Check database file
ls -lah /data/
```

### Permission Issues

```bash
# The container runs as user 'app'
# Ensure volume has correct permissions

# Fix permissions on bind mount
sudo chown -R 1000:1000 /path/to/data
```

### Build Issues

```bash
# Clean build without cache
docker build --no-cache -t mathub:latest .

# Check build logs
docker build -t mathub:latest . 2>&1 | tee build.log
```

## Production Checklist

- [ ] Use named volumes or bind mounts for `/data`
- [ ] Set up regular database backups
- [ ] Configure reverse proxy with HTTPS
- [ ] Set appropriate environment variables
- [ ] Enable health checks in orchestration
- [ ] Monitor container logs
- [ ] Set resource limits (CPU, memory)
- [ ] Use specific image tags, not `latest`
- [ ] Implement log rotation
- [ ] Configure restart policy

## Docker Compose Production Example

```yaml
version: "3.8"

services:
  mathub:
    image: ghcr.io/hareeshbabu82ns/mathub:v1.0.0
    container_name: mathub
    restart: unless-stopped
    ports:
      - "127.0.0.1:4000:4000" # Only expose locally
    volumes:
      - mathub-data:/data
    environment:
      - NODE_ENV=production
      - PORT=4000
      - DATABASE_URL=file:/data/mathub.db
    deploy:
      resources:
        limits:
          cpus: "1.0"
          memory: 512M
        reservations:
          cpus: "0.5"
          memory: 256M
    healthcheck:
      test:
        [
          "CMD",
          "wget",
          "--no-verbose",
          "--tries=1",
          "--spider",
          "http://localhost:4000/health",
        ]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

volumes:
  mathub-data:
    driver: local
    driver_opts:
      type: none
      o: bind
      device: /opt/mathub/data
```

## GitHub Actions Deployment

The project includes automated Docker builds via GitHub Actions:

- **Trigger**: Push to main/next branch or version tags
- **Registry**: GitHub Container Registry (ghcr.io)
- **Architectures**: linux/amd64, linux/arm64
- **Caching**: Enabled for faster builds

See `.github/workflows/docker-build-push.yml` for details.

## Support

For issues related to Docker deployment:

1. Check container logs: `docker logs mathub`
2. Verify environment variables
3. Ensure volumes are properly mounted
4. Check GitHub Issues for known problems

---

**Last Updated**: November 1, 2025
