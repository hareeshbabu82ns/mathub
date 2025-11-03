# Deployment Checklist

This checklist ensures a smooth deployment of MathHub to production.

## Pre-Deployment

### Code Preparation

- [ ] All tests passing locally
- [ ] No linter errors or warnings
- [ ] Code reviewed and approved
- [ ] All dependencies updated and audited (`npm audit`)
- [ ] Database migrations tested
- [ ] Environment variables documented

### Version Management

- [ ] Version bumped in `package.json` (client and server)
- [ ] `CHANGELOG.md` updated with changes
- [ ] Git tag created (`git tag v1.0.0`)
- [ ] Tag pushed to remote (`git push origin v1.0.0`)

### Docker Build

- [ ] Docker image builds successfully locally
- [ ] Multi-architecture build tested (amd64, arm64)
- [ ] Image size optimized (< 500MB preferred)
- [ ] Health check endpoint working
- [ ] Container starts and serves requests

### Documentation

- [ ] README.md updated
- [ ] API documentation current
- [ ] Migration guides complete
- [ ] Environment variable list accurate

## Server Setup

### Initial Setup (First Time Only)

- [ ] Server provisioned with adequate resources

  - [ ] CPU: 2+ cores
  - [ ] RAM: 4GB+ recommended
  - [ ] Disk: 20GB+ with growth capacity
  - [ ] OS: Ubuntu 22.04 LTS or similar

- [ ] Docker installed and configured

  ```bash
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker $USER
  ```

- [ ] Docker Compose installed

  ```bash
  sudo apt-get update
  sudo apt-get install docker-compose-plugin
  ```

- [ ] Deployment directory created

  ```bash
  sudo mkdir -p /opt/mathub
  sudo chown $USER:$USER /opt/mathub
  ```

- [ ] SSH key for deployment configured
  - [ ] Key generated (`ssh-keygen -t ed25519`)
  - [ ] Public key added to server (`~/.ssh/authorized_keys`)
  - [ ] Private key added to GitHub Secrets

### Network Configuration

- [ ] Firewall configured

  ```bash
  sudo ufw allow 22/tcp      # SSH
  sudo ufw allow 80/tcp      # HTTP
  sudo ufw allow 443/tcp     # HTTPS
  sudo ufw enable
  ```

- [ ] Reverse proxy set up (Nginx/Caddy/Traefik)
- [ ] SSL/TLS certificates obtained (Let's Encrypt)
- [ ] DNS records configured
  - [ ] A record pointing to server IP
  - [ ] AAAA record if using IPv6

### Security

- [ ] SSH key-based authentication only (disable password auth)
- [ ] Non-root user for deployment
- [ ] Fail2ban or similar installed
- [ ] Automatic security updates enabled
- [ ] Docker socket secured (not exposed)
- [ ] Database file permissions restricted

## GitHub Configuration

### Repository Secrets

- [ ] `DEPLOY_HOST` - Server hostname or IP
- [ ] `DEPLOY_USER` - SSH username
- [ ] `DEPLOY_SSH_KEY` - Private SSH key
- [ ] `DEPLOY_PORT` - SSH port (usually 22)
- [ ] `DEPLOY_PATH` - Deployment directory path
- [ ] `SLACK_WEBHOOK` - (Optional) Notification webhook

### Repository Settings

- [ ] Branch protection rules enabled for `main`/`next`
- [ ] Require pull request reviews
- [ ] Require status checks to pass
- [ ] GitHub Container Registry enabled
- [ ] Actions permissions configured

### Workflow Files

- [ ] `docker-build-push.yml` configured
- [ ] `ci-cd.yml` configured
- [ ] `deploy.yml` configured and tested
- [ ] Workflow badges added to README

## Deployment Process

### Pre-Deploy Verification

- [ ] Staging environment tested (if available)
- [ ] Database backup completed
- [ ] Rollback plan documented
- [ ] Maintenance window scheduled (if needed)
- [ ] Team notified of deployment

### Automated Deployment

- [ ] GitHub Actions workflow triggered
- [ ] Docker image built and pushed
- [ ] SSH connection to server successful
- [ ] Old container stopped gracefully
- [ ] New container started successfully
- [ ] Health checks passing

### Manual Verification

- [ ] Application accessible at production URL
- [ ] Database migrations applied correctly
  ```bash
  docker exec mathub npm run prisma:migrate
  ```
- [ ] API endpoints responding correctly
  ```bash
  curl https://your-domain.com/api/tests
  ```
- [ ] Static files served correctly
- [ ] WebSocket connections working (if applicable)

### Database Verification

- [ ] Database file exists and has correct permissions
  ```bash
  docker exec mathub ls -la /data/mathub.db
  ```
- [ ] Schema matches expected version
  ```bash
  docker exec mathub npm run prisma:migrate status
  ```
- [ ] Data integrity verified
- [ ] Backup completed post-deployment

## Post-Deployment

### Monitoring Setup

- [ ] Application logs tailing correctly
  ```bash
  docker logs -f mathub
  ```
- [ ] Resource usage monitored (CPU, RAM, disk)
  ```bash
  docker stats mathub
  ```
- [ ] Error tracking configured (Sentry, etc.)
- [ ] Uptime monitoring enabled (UptimeRobot, etc.)
- [ ] Performance monitoring active (APM tool)

### Performance Verification

- [ ] Response times acceptable (< 500ms for API)
- [ ] Database query performance good
- [ ] Static asset loading fast
- [ ] No memory leaks detected
- [ ] CPU usage reasonable (< 50% average)

### Security Verification

- [ ] HTTPS working correctly
- [ ] Security headers present
  ```bash
  curl -I https://your-domain.com
  ```
- [ ] No sensitive data in logs
- [ ] CORS configured correctly
- [ ] Rate limiting working (if implemented)

### Documentation Updates

- [ ] Deployment recorded in CHANGELOG
- [ ] Team documentation updated
- [ ] Any configuration changes documented
- [ ] Known issues documented

### Communication

- [ ] Deployment announcement sent
- [ ] Stakeholders notified
- [ ] Support team briefed
- [ ] Documentation links shared

## Rollback Plan

### If Issues Arise

- [ ] Rollback procedure documented
  ```bash
  cd /opt/mathub
  docker-compose down
  # Edit docker-compose.yml to use previous version
  docker-compose up -d
  ```
- [ ] Database restore tested
  ```bash
  docker cp backup.db mathub:/data/mathub.db
  docker restart mathub
  ```
- [ ] Previous Docker image tag noted
- [ ] Rollback tested in staging
- [ ] Rollback decision criteria defined

## Ongoing Maintenance

### Daily

- [ ] Check application logs for errors
- [ ] Verify health check endpoint
- [ ] Monitor resource usage

### Weekly

- [ ] Review security advisories
- [ ] Check for dependency updates
- [ ] Verify backup integrity
- [ ] Review error tracking reports

### Monthly

- [ ] Security patch updates
- [ ] Dependency updates
- [ ] Performance review
- [ ] Capacity planning review
- [ ] Database optimization
- [ ] Old backup cleanup

### Quarterly

- [ ] Full security audit
- [ ] Disaster recovery test
- [ ] Load testing
- [ ] Cost optimization review

## Emergency Contacts

- **DevOps Lead**: [Name/Contact]
- **Backend Lead**: [Name/Contact]
- **Frontend Lead**: [Name/Contact]
- **Database Admin**: [Name/Contact]
- **On-Call Schedule**: [Link]

## Useful Commands

### Docker Management

```bash
# View logs
docker logs -f mathub --tail 100

# Restart container
docker restart mathub

# Execute command in container
docker exec -it mathub bash

# View resource usage
docker stats mathub

# Inspect container
docker inspect mathub
```

### Database Management

```bash
# Open Prisma Studio (careful in production!)
docker exec -it mathub npm run prisma:studio

# View migration status
docker exec mathub npm run prisma:migrate status

# Create database backup
docker cp mathub:/data/mathub.db ./backup-$(date +%Y%m%d-%H%M%S).db

# Restore database backup
docker cp backup.db mathub:/data/mathub.db
docker restart mathub
```

### System Monitoring

```bash
# Disk usage
df -h

# Memory usage
free -h

# CPU info
top

# Docker disk usage
docker system df

# Clean up unused Docker resources
docker system prune -a --volumes
```

## Troubleshooting Guide

### Container Won't Start

1. Check logs: `docker logs mathub`
2. Verify environment variables
3. Check database file permissions
4. Verify port availability: `sudo netstat -tulpn | grep 4000`
5. Check Docker daemon: `sudo systemctl status docker`

### Database Issues

1. Check file exists: `docker exec mathub ls -la /data/mathub.db`
2. Verify migrations: `docker exec mathub npm run prisma:migrate status`
3. Check permissions: Database file should be owned by app user (uid 1000)
4. Restore from backup if corrupted

### Performance Issues

1. Check resource usage: `docker stats mathub`
2. Review application logs for slow queries
3. Check disk space: `df -h`
4. Verify network connectivity
5. Consider scaling resources

### Network Issues

1. Verify container is running: `docker ps`
2. Check health endpoint: `curl http://localhost:4000/`
3. Test from outside: `curl http://your-server-ip:4000/`
4. Check firewall rules: `sudo ufw status`
5. Verify reverse proxy configuration

## References

- [Docker Documentation](https://docs.docker.com/)
- [Prisma Production Best Practices](https://www.prisma.io/docs/guides/performance-and-optimization/connection-management)
- [Express.js Production Practices](https://expressjs.com/en/advanced/best-practice-performance.html)
- [Project DOCKER.md](./DOCKER.md)

---

**Last Updated**: 2025-01-XX  
**Version**: 1.0.0
