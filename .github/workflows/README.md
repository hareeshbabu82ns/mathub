# GitHub Actions Workflows

This directory contains automated CI/CD workflows for the MathHub project.

## Workflows

### 1. CI/CD Pipeline (`ci-cd.yml`)

**Triggers:**

- Push to `main` or `mathub-vite` branches
- Pull requests to `main` or `mathub-vite`
- Manual dispatch

**Jobs:**

#### Test Client

- Sets up Node.js 20
- Installs dependencies with npm
- Runs ESLint
- Runs tests with Vitest
- Builds the production bundle

#### Test Server

- Sets up Node.js 20
- Installs Yarn
- Installs dependencies
- Generates Prisma Client
- Builds TypeScript

#### Build Status

- Aggregates results from client and server tests
- Reports overall build status

**Usage:**

- Automatically runs on every commit and PR
- Ensures code quality before merging
- Validates both frontend and backend

### 2. Docker Build and Push (`docker-build-push.yml`)

**Triggers:**

- Push to `main` or `mathub-vite` branches
- Push of version tags (`v*.*.*`)
- Pull requests (build only, no push)
- Manual dispatch

**Features:**

- Multi-platform builds (linux/amd64, linux/arm64)
- Pushes to GitHub Container Registry (ghcr.io)
- Automatic image tagging with multiple strategies
- Build cache optimization
- Docker Buildx for advanced features

**Image Tags Generated:**

- `latest` - For default branch pushes
- `v1.0.0` - For version tags
- `v1.0` - Major.minor version
- `v1` - Major version only
- `mathub-vite` - Branch name
- `mathub-vite-abc1234` - Branch + commit SHA

**Usage:**

```bash
# Pull the latest image
docker pull ghcr.io/hareeshbabu82ns/mathub:latest

# Pull a specific version
docker pull ghcr.io/hareeshbabu82ns/mathub:v1.0.0

# Pull a branch build
docker pull ghcr.io/hareeshbabu82ns/mathub:mathub-vite

# Run the container
docker run -d \
  -p 4000:4000 \
  -e MONGO_URI="mongodb+srv://..." \
  -e MONGO_DATA_BASE_NAME="mathub" \
  -e DATABASE_URL="mongodb+srv://..." \
  -e PORT=4000 \
  --name mathub \
  ghcr.io/hareeshbabu82ns/mathub:latest
```

## Setup Requirements

### Secrets

The workflows use these GitHub secrets (automatically available):

- `GITHUB_TOKEN` - For authenticating with GitHub Container Registry

### Permissions

Required permissions are configured in the workflow files:

- `contents: read` - Read repository contents
- `packages: write` - Push to GitHub Container Registry

## Local Testing

### Test the Docker Build Locally

```bash
# Build the image
docker build -t mathub:local .

# Run the image
docker run -p 4000:4000 \
  -e MONGO_URI="your_uri" \
  -e MONGO_DATA_BASE_NAME="mathub" \
  -e DATABASE_URL="your_uri" \
  mathub:local

# Test multi-platform build (requires buildx)
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t mathub:local .
```

### Test CI Steps Locally

```bash
# Client tests
cd client
npm ci
npm run lint
npm run test
npm run build

# Server tests
cd server
yarn install --frozen-lockfile
yarn prisma:gen
yarn build
```

## Workflow Customization

### Adding New Environments

Edit `docker-build-push.yml` to add staging/production triggers:

```yaml
on:
  push:
    branches:
      - main
      - mathub-vite
      - staging # Add staging
      - production # Add production
```

### Custom Docker Registry

To use a different registry (e.g., Docker Hub):

```yaml
env:
  REGISTRY: docker.io
  IMAGE_NAME: your-username/mathub
```

Then update the login action:

```yaml
- name: Log in to Docker Hub
  uses: docker/login-action@v3
  with:
    username: ${{ secrets.DOCKERHUB_USERNAME }}
    password: ${{ secrets.DOCKERHUB_TOKEN }}
```

### Adding Deployment

Add a deployment job after successful builds:

```yaml
deploy:
  needs: [build-and-push]
  runs-on: ubuntu-latest
  if: github.ref == 'refs/heads/main'

  steps:
    - name: Deploy to production
      run: |
        # Your deployment commands
        echo "Deploying to production..."
```

## Troubleshooting

### Build Failures

1. **Client build fails:**

   - Check `npm ci` logs for dependency issues
   - Verify ESLint rules
   - Check test failures

2. **Server build fails:**

   - Verify Prisma schema is valid
   - Check TypeScript compilation errors
   - Ensure all imports are correct

3. **Docker build fails:**
   - Check Dockerfile syntax
   - Verify all COPY paths exist
   - Check for missing dependencies

### Permission Errors

If you get permission errors pushing to GHCR:

1. Check repository settings → Actions → General
2. Ensure "Read and write permissions" is enabled
3. Verify the `GITHUB_TOKEN` has package permissions

### Cache Issues

If builds are slow or failing due to cache:

```yaml
# Clear cache by changing cache key
cache-from: type=gha,scope=main
cache-to: type=gha,mode=max,scope=main
```

## Monitoring

### Check Workflow Status

- Visit: `https://github.com/hareeshbabu82ns/mathub/actions`
- View individual workflow runs
- Check logs for detailed information

### Package Registry

- Visit: `https://github.com/hareeshbabu82ns?tab=packages`
- View all published images
- Manage package visibility and permissions

## Best Practices

1. **Always test locally** before pushing
2. **Use semantic versioning** for releases (v1.0.0, v1.1.0, etc.)
3. **Review workflow logs** after changes
4. **Keep dependencies updated** in workflow files
5. **Use caching** to speed up builds
6. **Pin action versions** for stability (e.g., `@v4` instead of `@latest`)

## Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Docker Build Push Action](https://github.com/docker/build-push-action)
- [GitHub Container Registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)
