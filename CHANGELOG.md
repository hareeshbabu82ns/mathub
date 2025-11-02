# Changelog

All notable changes to the MathHub project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added - November 1, 2025

#### Development Workflow Improvements

- **Root-level package.json scripts** for running client and server concurrently

  - `npm run dev` - Start both client and server in parallel
  - `npm run dev:server` - Start server only
  - `npm run dev:client` - Start client only
  - `npm run build` - Build both projects
  - `npm run start` - Start both production builds
  - `npm run install:all` - Install all dependencies
  - `npm run prisma:gen` - Generate Prisma Client from root
  - `npm run test` - Run all tests

- **Automated version management and release workflow**

  - `npm run version:patch` - Bump patch version (1.0.0 → 1.0.1)
  - `npm run version:minor` - Bump minor version (1.0.0 → 1.1.0)
  - `npm run version:major` - Bump major version (1.0.0 → 2.0.0)
  - `npm run version:sync` - Sync versions across all package.json files
  - `npm run release:patch` - Complete patch release (test, build, version, commit, tag)
  - `npm run release:minor` - Complete minor release workflow
  - `npm run release:major` - Complete major release workflow
  - `npm run push` - Push current branch to GitHub
  - `npm run push:tags` - Push branch and tags (triggers CI/CD)
  - `npm run changelog` - Generate/update CHANGELOG.md with conventional commits

- **Version synchronization**

  - Automatically syncs version across root, client, and server package.json
  - Ensures consistency across monorepo
  - Single source of truth for version number

- **Concurrently package** (^8.2.2) for better multi-process management

  - Colored output for each process
  - Proper process cleanup on exit
  - Better error handling

- **Conventional Changelog CLI** (^4.1.0) for automated changelog generation
  - Angular commit message convention
  - Groups changes by type (feat, fix, docs, etc.)
  - Automatic version linking

#### CI/CD Pipeline

- **GitHub Actions CI/CD workflow** (`.github/workflows/ci-cd.yml`)

  - Automated testing on every push and PR
  - Client testing (lint, test, build)
  - Server testing (Prisma generation, build)
  - Build status reporting
  - Runs on Node.js 20
  - Supports manual workflow dispatch

- **Docker Build and Push workflow** (`.github/workflows/docker-build-push.yml`)
  - Automated Docker image builds
  - Multi-platform support (linux/amd64, linux/arm64)
  - Push to GitHub Container Registry (ghcr.io)
  - Multiple tagging strategies:
    - `latest` - Latest main branch
    - Semantic versions (`v1.0.0`, `v1.0`, `v1`)
    - Branch names (`mathub-vite`)
    - Branch + SHA (`mathub-vite-abc1234`)
  - Build cache optimization
  - Triggers on version tags, branch pushes, and PRs
  - Manual workflow dispatch support

#### Documentation

- **Comprehensive workflow documentation** (`.github/workflows/README.md`)

  - Detailed workflow explanations
  - Usage examples
  - Troubleshooting guide
  - Customization instructions
  - Local testing guide
  - Best practices

- **Enhanced QUICKSTART.md**

  - Added concurrent development section
  - Root-level commands documentation
  - CI/CD and Docker registry usage
  - Container pull and run examples
  - Manual workflow trigger instructions

- **Updated PROJECT_INVESTIGATION.md**

  - Root-level scripts reference table
  - CI/CD pipeline section
  - Enhanced Docker deployment section
  - GitHub Actions integration details
  - Multi-platform build information

- **New SETUP_IMPROVEMENTS.md**
  - Complete summary of all changes
  - Benefits analysis
  - Command cheat sheet
  - Next steps recommendations
  - Resource links

#### Build Optimization

- **Enhanced .dockerignore**
  - Better organized by category
  - More comprehensive exclusions
  - Reduces Docker build context size
  - Faster builds with fewer files
  - Excludes test files and documentation

### Changed

#### Package Configuration

- Updated root `package.json` with:
  - Better description
  - Keywords for discoverability
  - Author information
  - Development dependencies

#### Development Experience

- Simplified development workflow from 2 terminals to 1
- Unified command interface from root directory
- Better error handling with concurrently
- Colored console output for better visibility

### Infrastructure

#### Container Registry

- Images now published to `ghcr.io/hareeshbabu82ns/mathub`
- Automatic versioning on git tags
- Multi-architecture support for wider deployment options
- Optimized caching for faster builds

#### Continuous Integration

- Automated testing prevents broken code from merging
- Build status visible on every PR
- Multi-job workflow for parallel testing
- Separate client and server validation

---

## Previous Versions

### [0.0.19] - Pre-CI/CD

- Client version with Vite migration complete
- Basic Docker support
- Manual testing and deployment
- Separate client and server workflows

### [0.0.4] - Initial Server

- Express.js + GraphQL API
- MongoDB + Prisma integration
- Push notification support
- Basic Docker configuration

---

## Migration Notes

### For Developers

**Before:**

```bash
# Terminal 1
cd server
yarn install
yarn serve

# Terminal 2
cd client
npm install
npm run dev
```

**After:**

```bash
# Single terminal
npm run install:all
npm run dev
```

### For CI/CD

**Before:**

- Manual Docker builds
- Manual testing
- Manual deployment
- Manual image tagging

**After:**

- Automatic on every push
- Automated testing
- Automatic image builds
- Smart tagging strategies

---

## Breaking Changes

None. All changes are additive and backward compatible.

---

## Deprecations

None.

---

## Security

- No security vulnerabilities introduced
- All dependencies vetted and up-to-date
- GitHub Actions use pinned versions
- Container images scanned during build

---

## Dependencies

### Added

- `concurrently` ^8.2.2 (dev)

### Updated

None in this release.

### Removed

None.

---

## Contributors

- **hareeshbabu82ns** - Project owner and maintainer

---

## Links

- [Repository](https://github.com/hareeshbabu82ns/mathub)
- [Container Registry](https://github.com/hareeshbabu82ns?tab=packages)
- [Actions](https://github.com/hareeshbabu82ns/mathub/actions)
- [Issues](https://github.com/hareeshbabu82ns/mathub/issues)

---

**Last Updated:** November 1, 2025  
**Current Branch:** mathub-vite  
**Status:** Active Development
