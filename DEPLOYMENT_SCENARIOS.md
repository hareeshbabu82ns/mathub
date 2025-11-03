# Deployment Scenarios - Quick Reference

## Scenario 1: First Time Production Deployment

**Goal**: Deploy MathHub to production for the first time

### Steps:

1. **Prepare Server**

   ```bash
   # SSH into server
   ssh user@your-server.com

   # Install Docker
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker $USER

   # Install Docker Compose
   sudo apt-get update
   sudo apt-get install docker-compose-plugin

   # Create deployment directory
   sudo mkdir -p /opt/mathub
   sudo chown $USER:$USER /opt/mathub
   cd /opt/mathub
   ```

2. **Setup GitHub Secrets**

   - Go to: `Settings → Secrets and variables → Actions → New repository secret`
   - Add:
     - `DEPLOY_HOST`: your-server.com
     - `DEPLOY_USER`: your-username
     - `DEPLOY_SSH_KEY`: (paste private key content)
     - `DEPLOY_PATH`: /opt/mathub

3. **Create docker-compose.yml on server**

   ```bash
   cat > docker-compose.yml << 'EOF'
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
   EOF
   ```

4. **Deploy via GitHub Actions**

   ```bash
   # Locally, tag and push
   git tag v1.0.0
   git push origin v1.0.0

   # Or manually trigger workflow via GitHub Actions UI
   ```

5. **Verify Deployment**
   ```bash
   # On server
   docker ps
   docker logs mathub
   curl http://localhost:4000/
   ```

---

## Scenario 2: Update to New Version

**Goal**: Deploy a new version with zero downtime

### Steps:

1. **Prepare Release**

   ```bash
   # Update version in package.json
   # Update CHANGELOG.md
   git add -A
   git commit -m "Release v1.1.0"
   git tag v1.1.0
   git push origin next
   git push origin v1.1.0
   ```

2. **Automatic Deployment**

   - GitHub Actions will:
     - Build Docker image
     - Push to GitHub Container Registry
     - Deploy to server
     - Backup database
     - Update running container

3. **Monitor Deployment**

   ```bash
   # Watch GitHub Actions progress
   # Or SSH to server and monitor
   ssh user@your-server.com
   docker logs -f mathub
   ```

4. **Verify New Version**

   ```bash
   # Check version endpoint (if implemented)
   curl http://your-domain.com/api/version

   # Check health
   curl http://your-domain.com/
   ```

---

## Scenario 3: Rollback to Previous Version

**Goal**: Quickly revert to the last working version

### Steps:

1. **Identify Issue**

   ```bash
   ssh user@your-server.com
   docker logs mathub --tail 100
   ```

2. **Quick Rollback**

   ```bash
   cd /opt/mathub

   # Find previous image version
   docker images | grep mathub

   # Edit docker-compose.yml
   nano docker-compose.yml
   # Change image: ghcr.io/hareeshbabu82ns/mathub:v1.1.0
   # To:     image: ghcr.io/hareeshbabu82ns/mathub:v1.0.0

   # Restart with previous version
   docker-compose down
   docker-compose up -d
   ```

3. **Verify Rollback**

   ```bash
   docker ps
   docker logs mathub
   curl http://localhost:4000/
   ```

4. **Restore Database (if needed)**

   ```bash
   # Find recent backup
   ls -lh backup-*.db

   # Restore
   docker cp backup-20250101-120000.db mathub:/data/mathub.db
   docker restart mathub
   ```

---

## Scenario 4: Database Migration

**Goal**: Apply database schema changes safely

### Steps:

1. **Backup Current Database**

   ```bash
   ssh user@your-server.com
   cd /opt/mathub
   docker cp mathub:/data/mathub.db ./backup-pre-migration-$(date +%Y%m%d-%H%M%S).db
   ```

2. **Test Migration Locally**

   ```bash
   # On local machine
   cd server
   npm run prisma:migrate dev --name your_migration_name

   # Test thoroughly
   npm run dev
   ```

3. **Deploy with Migration**

   ```bash
   # Push changes
   git add prisma/migrations
   git commit -m "Add migration: your_migration_name"
   git push origin next

   # Tag release
   git tag v1.2.0
   git push origin v1.2.0
   ```

4. **Verify Migration on Server**

   ```bash
   ssh user@your-server.com

   # Check migration status
   docker exec mathub npm run prisma:migrate status

   # View database schema
   docker exec mathub npm run prisma:studio
   # Access at http://localhost:5555
   ```

5. **Rollback if Issues**

   ```bash
   # Stop container
   docker-compose down

   # Restore backup
   docker cp backup-pre-migration-*.db mathub:/data/mathub.db

   # Rollback to previous version
   # (edit docker-compose.yml)
   docker-compose up -d
   ```

---

## Scenario 5: Environment Variable Changes

**Goal**: Update environment variables without rebuilding image

### Steps:

1. **Edit docker-compose.yml**

   ```bash
   ssh user@your-server.com
   cd /opt/mathub
   nano docker-compose.yml
   ```

2. **Add/Modify Environment Variables**

   ```yaml
   services:
     mathub:
       # ... existing config ...
       environment:
         - NODE_ENV=production
         - DATABASE_URL=file:/data/mathub.db
         - NEW_VARIABLE=new_value
         - LOG_LEVEL=debug # Change existing
   ```

3. **Restart Container**

   ```bash
   docker-compose down
   docker-compose up -d
   ```

4. **Verify Changes**

   ```bash
   # Check environment variables
   docker exec mathub env | grep NEW_VARIABLE

   # Check logs
   docker logs mathub --tail 50
   ```

---

## Scenario 6: Scale to Multiple Instances

**Goal**: Run multiple instances behind a load balancer

### Steps:

1. **Setup Load Balancer (Nginx)**

   ```bash
   # Install Nginx
   sudo apt-get install nginx

   # Create configuration
   sudo nano /etc/nginx/sites-available/mathub
   ```

2. **Nginx Configuration**

   ```nginx
   upstream mathub_backend {
       least_conn;
       server localhost:4001;
       server localhost:4002;
       server localhost:4003;
   }

   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://mathub_backend;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       }
   }
   ```

3. **Update docker-compose.yml**

   ```yaml
   services:
     mathub-1:
       image: ghcr.io/hareeshbabu82ns/mathub:latest
       ports:
         - "4001:4000"
       volumes:
         - mathub-data:/data
       environment:
         - NODE_ENV=production
         - DATABASE_URL=file:/data/mathub.db
       restart: unless-stopped

     mathub-2:
       image: ghcr.io/hareeshbabu82ns/mathub:latest
       ports:
         - "4002:4000"
       volumes:
         - mathub-data:/data
       environment:
         - NODE_ENV=production
         - DATABASE_URL=file:/data/mathub.db
       restart: unless-stopped

     mathub-3:
       image: ghcr.io/hareeshbabu82ns/mathub:latest
       ports:
         - "4003:4000"
       volumes:
         - mathub-data:/data
       environment:
         - NODE_ENV=production
         - DATABASE_URL=file:/data/mathub.db
       restart: unless-stopped

   volumes:
     mathub-data:
   ```

4. **Deploy**

   ```bash
   # Enable Nginx site
   sudo ln -s /etc/nginx/sites-available/mathub /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx

   # Start containers
   docker-compose up -d
   ```

**Note**: SQLite may have locking issues with multiple writers. Consider PostgreSQL for true multi-instance deployments.

---

## Scenario 7: Setup SSL with Let's Encrypt

**Goal**: Secure your deployment with HTTPS

### Steps:

1. **Install Certbot**

   ```bash
   sudo apt-get update
   sudo apt-get install certbot python3-certbot-nginx
   ```

2. **Obtain Certificate**

   ```bash
   sudo certbot --nginx -d your-domain.com
   ```

3. **Auto-Renewal**

   ```bash
   # Test renewal
   sudo certbot renew --dry-run

   # Certbot automatically sets up cron job
   sudo systemctl status certbot.timer
   ```

4. **Update Nginx Config (done automatically by Certbot)**

   ```nginx
   server {
       listen 443 ssl http2;
       server_name your-domain.com;

       ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

       # ... rest of config
   }
   ```

---

## Scenario 8: Monitoring and Alerting

**Goal**: Get notified of issues automatically

### Option A: Simple Uptime Monitoring

1. **Use UptimeRobot (Free)**
   - Sign up at [uptimerobot.com](https://uptimerobot.com)
   - Add HTTP(s) monitor: `https://your-domain.com/`
   - Set check interval: 5 minutes
   - Configure alerts: Email, Slack, Discord, etc.

### Option B: Server Monitoring

1. **Install Netdata**

   ```bash
   bash <(curl -Ss https://my-netdata.io/kickstart.sh)
   ```

2. **Access Dashboard**

   ```
   http://your-server-ip:19999
   ```

3. **Secure with Nginx**
   ```nginx
   location /netdata/ {
       proxy_pass http://localhost:19999/;
       auth_basic "Restricted";
       auth_basic_user_file /etc/nginx/.htpasswd;
   }
   ```

### Option C: Application Monitoring

1. **Add Health Check Endpoint**

   ```typescript
   // server/src/index.ts
   app.get("/health", (req, res) => {
     res.json({
       status: "ok",
       timestamp: new Date().toISOString(),
       uptime: process.uptime(),
       version: process.env.npm_package_version,
     });
   });
   ```

2. **Monitor with Custom Script**

   ```bash
   #!/bin/bash
   # health-check.sh
   ENDPOINT="http://localhost:4000/health"
   RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" $ENDPOINT)

   if [ $RESPONSE -ne 200 ]; then
       echo "Health check failed! Status: $RESPONSE"
       # Send alert (email, Slack, etc.)
   fi
   ```

3. **Add to Cron**
   ```bash
   # Run every 5 minutes
   */5 * * * * /opt/mathub/health-check.sh
   ```

---

## Scenario 9: Database Backup Automation

**Goal**: Automated daily backups with retention

### Steps:

1. **Create Backup Script**

   ```bash
   cat > /opt/mathub/backup.sh << 'EOF'
   #!/bin/bash
   BACKUP_DIR="/opt/mathub/backups"
   DATE=$(date +%Y%m%d-%H%M%S)
   BACKUP_FILE="$BACKUP_DIR/mathub-$DATE.db"

   # Create backup directory
   mkdir -p $BACKUP_DIR

   # Backup database
   docker cp mathub:/data/mathub.db $BACKUP_FILE

   # Compress
   gzip $BACKUP_FILE

   # Delete backups older than 30 days
   find $BACKUP_DIR -name "mathub-*.db.gz" -mtime +30 -delete

   echo "Backup completed: $BACKUP_FILE.gz"
   EOF

   chmod +x /opt/mathub/backup.sh
   ```

2. **Schedule with Cron**

   ```bash
   # Edit crontab
   crontab -e

   # Add daily backup at 2 AM
   0 2 * * * /opt/mathub/backup.sh >> /var/log/mathub-backup.log 2>&1
   ```

3. **Test Backup**
   ```bash
   /opt/mathub/backup.sh
   ls -lh /opt/mathub/backups/
   ```

---

## Scenario 10: Disaster Recovery

**Goal**: Recover from complete server failure

### Preparation:

1. **Document Current Setup**

   - Server specifications
   - Docker Compose configuration
   - Environment variables
   - DNS settings
   - SSL certificates

2. **Regular Offsite Backups**

   ```bash
   # Sync backups to remote location
   rsync -avz /opt/mathub/backups/ backup-server:/backups/mathub/

   # Or use cloud storage
   aws s3 sync /opt/mathub/backups/ s3://your-bucket/mathub-backups/
   ```

### Recovery Steps:

1. **Setup New Server**

   - Follow "Scenario 1: First Time Production Deployment"

2. **Restore Database**

   ```bash
   # Copy latest backup to new server
   scp backup-server:/backups/mathub/latest.db.gz new-server:/opt/mathub/

   # On new server
   gunzip latest.db.gz
   docker cp latest.db mathub:/data/mathub.db
   docker restart mathub
   ```

3. **Update DNS**

   - Point domain to new server IP
   - Wait for propagation (5-60 minutes)

4. **Verify Everything Works**
   - Test all functionality
   - Check database integrity
   - Verify SSL certificates

---

## Quick Command Reference

### Deployment

```bash
# Deploy new version
git tag v1.x.x && git push origin v1.x.x

# Manual trigger
gh workflow run deploy.yml -f environment=production
```

### Container Management

```bash
# View logs
docker logs -f mathub --tail 100

# Restart
docker restart mathub

# Update and restart
docker-compose pull && docker-compose up -d

# Shell access
docker exec -it mathub bash
```

### Database

```bash
# Backup
docker cp mathub:/data/mathub.db backup-$(date +%Y%m%d).db

# Restore
docker cp backup.db mathub:/data/mathub.db && docker restart mathub

# Migrations
docker exec mathub npm run prisma:migrate status
docker exec mathub npm run prisma:studio
```

### Troubleshooting

```bash
# Check health
curl http://localhost:4000/

# View resources
docker stats mathub

# Check disk
df -h

# View processes
docker top mathub
```

---

## Best Practices Summary

1. **Always backup before deployments**
2. **Test in staging first (if available)**
3. **Use version tags for releases**
4. **Monitor deployments actively**
5. **Have a rollback plan ready**
6. **Keep documentation updated**
7. **Schedule regular maintenance windows**
8. **Automate repetitive tasks**
9. **Monitor disk space and resources**
10. **Practice disaster recovery**

---

**Quick Help**: For detailed information, see [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) and [DOCKER.md](./DOCKER.md)
