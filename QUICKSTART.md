# MathHub Quick Start Guide

## Prerequisites Status

✅ Node.js: v22.15.0  
✅ npm: v10.9.2  
✅ Yarn: v1.22.22

## Quick Start

### Option 1: Start Both Client and Server (Recommended)

```bash
# From the root directory
cd /root/mathub/mathub

# Install all dependencies (root, client, and server)
npm run install:all

# Set up environment for server
cd server
cat > .env << EOF
MONGO_URI=mongodb+srv://YOUR_MONGODB_URI
MONGO_DATA_BASE_NAME=mathub
DATABASE_URL=mongodb+srv://YOUR_MONGODB_URI
PORT=4000
EOF
cd ..

# Generate Prisma Client
npm run prisma:gen

# Start both client and server concurrently
npm run dev
```

Both services will be available at:

- **Client**: http://localhost:3000
- **API**: http://localhost:4000
- **GraphQL Playground**: http://localhost:4000/graphql

### Option 2: Start Manually (Separate Terminals)

#### Terminal 1 - Backend

```bash
cd server

# Install dependencies
yarn install

# Create .env file
cat > .env << EOF
MONGO_URI=mongodb+srv://YOUR_MONGODB_URI
MONGO_DATA_BASE_NAME=mathub
DATABASE_URL=mongodb+srv://YOUR_MONGODB_URI
PORT=4000
EOF

# Generate Prisma Client
yarn prisma:gen

# Start development server
yarn serve
```

Server will be available at:

- API: http://localhost:4000
- GraphQL Playground: http://localhost:4000/graphql

#### Terminal 2 - Frontend

```bash
cd client

# Install dependencies
npm install

# Start development server
npm run dev
```

Client will be available at:

- App: http://localhost:3000

## Development Workflow

### Root Level Commands (Recommended)

```bash
# Run both client and server
npm run dev

# Build both
npm run build

# Start production builds
npm run start

# Install all dependencies
npm run install:all

# Generate Prisma Client
npm run prisma:gen
```

### Server Development

```bash
cd server
yarn serve          # Development with hot reload
yarn build          # Build for production
yarn prisma:gen     # After schema changes
```

### Client Development

```bash
cd client
npm run dev         # Development server
npm run build       # Production build
npm run test        # Run tests
npm run lint        # Lint code
```

## Testing GraphQL API

Visit http://localhost:4000/graphql and try:

```graphql
# Query all tests
query {
  tests {
    id
    type
    createdAt
    questions
    answers {
      value
    }
  }
}

# Create a new test
mutation {
  createTest(data: { type: ABACUS, questions: "{}", answers: [] }) {
    id
    type
    createdAt
  }
}
```

## Common Issues

### MongoDB Connection

If you get connection errors:

1. Check your MONGO_URI is correct
2. Ensure your IP is whitelisted in MongoDB Atlas
3. Verify database user has proper permissions

### Port Already in Use

If ports 3000 or 4000 are in use:

```bash
# Find and kill process on port
lsof -ti:3000 | xargs kill -9
lsof -ti:4000 | xargs kill -9
```

### Prisma Client Issues

```bash
cd server
yarn prisma:gen     # Regenerate client
```

## Project Structure

```
mathub/
├── client/         # React + Vite Frontend
│   ├── src/
│   │   ├── pages/      # Page components
│   │   ├── components/ # Reusable components
│   │   ├── hooks/      # Custom hooks
│   │   └── lib/        # Utilities
│   └── public/         # Static assets
│
└── server/         # Express + GraphQL Backend
    ├── src/
    │   ├── graphql/    # Schema
    │   ├── routes/     # REST endpoints
    │   └── lib/        # Utilities
    └── prisma/         # Database schema
```

## Next Steps

1. **Set up MongoDB**: Get connection string from MongoDB Atlas
2. **Configure Environment**: Update .env files with your credentials
3. **Explore Features**:
   - Try the Abacus Test
   - Check the Dashboard
   - Adjust Settings
4. **Read Documentation**: Check PROJECT_INVESTIGATION.md for details
5. **Review Copilot Instructions**: See .github/copilot-instructions.md

## Useful Commands

### Root Level

```bash
npm run dev                     # Run both client and server
npm run build                   # Build both
npm run start                   # Start production builds
npm run install:all             # Install all dependencies
npm run prisma:gen              # Generate Prisma Client
npm run test                    # Run all tests
```

### Version Management & Releases

```bash
# Bump version and sync across all package.json files
npm run version:patch           # 1.0.0 -> 1.0.1 (bug fixes)
npm run version:minor           # 1.0.0 -> 1.1.0 (new features)
npm run version:major           # 1.0.0 -> 2.0.0 (breaking changes)

# Complete release (version + commit + tag)
npm run release:patch           # Full patch release
npm run release:minor           # Full minor release
npm run release:major           # Full major release

# Push to GitHub
npm run push                    # Push current branch
npm run push:tags               # Push branch and tags (triggers CI/CD)

# Generate changelog
npm run changelog               # Update CHANGELOG.md
```

**Example Release Workflow:**

```bash
# Make changes and commit
git add .
git commit -m "feat: add new feature"

# Create release (runs tests, builds, commits, tags)
npm run release:minor

# Push to GitHub (triggers Docker builds)
npm run push:tags
```

### Database

```bash
cd server
yarn prisma:gen                 # Generate Prisma Client
yarn prisma studio             # Open Prisma Studio (DB GUI)
```

### Docker

```bash
# Build and run with Docker
docker build -t mathub .
docker run -p 4000:4000 mathub

# Build multi-platform
docker buildx build --platform linux/amd64,linux/arm64 -t mathub .
```

## CI/CD and GitHub Actions

The project includes automated workflows for continuous integration and deployment:

### Workflows

1. **CI/CD Pipeline** (`.github/workflows/ci-cd.yml`)

   - Runs on every push and pull request
   - Tests client (lint, test, build)
   - Tests server (build, Prisma generation)
   - Reports build status

2. **Docker Build and Push** (`.github/workflows/docker-build-push.yml`)
   - Builds and pushes Docker images to GitHub Container Registry
   - Triggers on:
     - Push to main or mathub-vite branches
     - Version tags (v*.*.\*)
     - Manual workflow dispatch
   - Multi-platform builds (linux/amd64, linux/arm64)
   - Automatic tagging (latest, version, branch, SHA)

### Using GitHub Container Registry

Images are automatically pushed to `ghcr.io/hareeshbabu82ns/mathub`

```bash
# Pull the latest image
docker pull ghcr.io/hareeshbabu82ns/mathub:latest

# Pull a specific version
docker pull ghcr.io/hareeshbabu82ns/mathub:v1.0.0

# Run the container
docker run -p 4000:4000 \
  -e MONGO_URI="your_mongo_uri" \
  -e MONGO_DATA_BASE_NAME="mathub" \
  -e DATABASE_URL="your_mongo_uri" \
  ghcr.io/hareeshbabu82ns/mathub:latest
```

### Manual Workflow Trigger

You can manually trigger the Docker build from GitHub:

1. Go to Actions tab in your repository
2. Select "Docker Build and Push" workflow
3. Click "Run workflow"
4. Select branch and run

### Version Management

```bash
# Tag a new version
cd client  # or server
VERSION=$(jq -r .version package.json)
git tag "v$VERSION"
git push origin "v$VERSION"
```

## Resources

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:4000
- **GraphQL Playground**: http://localhost:4000/graphql
- **Documentation**: PROJECT_INVESTIGATION.md
- **Copilot Guide**: .github/copilot-instructions.md

## Need Help?

- Check PROJECT_INVESTIGATION.md for detailed architecture
- Review .github/copilot-instructions.md for code patterns
- Test GraphQL queries in the Playground
- Check console logs for errors

---

Happy coding! 🚀
