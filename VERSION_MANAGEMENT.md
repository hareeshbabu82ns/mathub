# Version Management and Release Workflow

This document describes the automated version management and release process for the MathHub project.

## Quick Reference

### Version Bump Commands

```bash
# Patch release (1.0.0 -> 1.0.1) - Bug fixes
npm run version:patch

# Minor release (1.0.0 -> 1.1.0) - New features, backward compatible
npm run version:minor

# Major release (1.0.0 -> 2.0.0) - Breaking changes
npm run version:major
```

### Release Commands

```bash
# Complete release workflow (version + commit + tag)
npm run release:patch    # For bug fixes
npm run release:minor    # For new features
npm run release:major    # For breaking changes

# Push changes and tags to GitHub
npm run push:tags
```

### Manual Commands

```bash
# Push current branch only
npm run push

# Push with all tags
npm run push:tags

# Generate changelog
npm run changelog
```

---

## Versioning Strategy

### Semantic Versioning (SemVer)

The project follows [Semantic Versioning 2.0.0](https://semver.org/):

**Format:** `MAJOR.MINOR.PATCH`

- **MAJOR** version (1.0.0 → 2.0.0)

  - Breaking changes
  - Incompatible API changes
  - Major architectural changes

- **MINOR** version (1.0.0 → 1.1.0)

  - New features
  - Backward compatible functionality
  - Non-breaking enhancements

- **PATCH** version (1.0.0 → 1.0.1)
  - Bug fixes
  - Documentation updates
  - Minor improvements

### Version Synchronization

When you bump the version, it automatically syncs across:

- Root `package.json`
- `client/package.json`
- `server/package.json`

---

## Available Scripts

### Version Bump (No Commit)

These commands only update version numbers in package.json files:

```bash
npm run version:patch    # 1.0.0 -> 1.0.1
npm run version:minor    # 1.0.0 -> 1.1.0
npm run version:major    # 1.0.0 -> 2.0.0
```

**What happens:**

1. Bumps version in root `package.json`
2. Syncs version to `client/package.json`
3. Syncs version to `server/package.json`
4. Prints confirmation message

**Use when:** You want to update versions manually without committing

### Complete Release (Version + Commit + Tag)

These commands perform the full release workflow:

```bash
npm run release:patch    # Bug fix release
npm run release:minor    # Feature release
npm run release:major    # Breaking change release
```

**What happens:**

1. Runs tests (`npm run test`)
2. Builds projects (`npm run build`)
3. Bumps version in all package.json files
4. Stages all changes (`git add .`)
5. Creates commit with message "Release vX.X.X"
6. Creates git tag `vX.X.X`
7. Prints next steps

**Use when:** You're ready to create a complete release

### Push to GitHub

```bash
# Push current branch only
npm run push

# Push branch and all tags
npm run push:tags
```

**What happens:**

- `push`: Pushes mathub-vite branch to origin
- `push:tags`: Pushes branch and all tags, triggering Docker builds

### Changelog Generation

```bash
npm run changelog
```

**What happens:**

- Generates/updates CHANGELOG.md
- Uses conventional commit format
- Groups changes by type (feat, fix, etc.)

---

## Release Workflow

### Standard Release Process

#### 1. Make Changes

```bash
# Work on features/fixes
git add .
git commit -m "feat: add new feature"
git commit -m "fix: resolve bug"
```

#### 2. Choose Release Type

**Bug fixes only?**

```bash
npm run release:patch
```

**New features (backward compatible)?**

```bash
npm run release:minor
```

**Breaking changes?**

```bash
npm run release:major
```

#### 3. Push to GitHub

```bash
npm run push:tags
```

This triggers:

- ✅ GitHub Actions CI/CD
- ✅ Docker image builds
- ✅ Container registry push
- ✅ Multi-platform builds

#### 4. Verify

- Check GitHub Actions: https://github.com/hareeshbabu82ns/mathub/actions
- Verify Docker images: https://github.com/hareeshbabu82ns?tab=packages
- Check git tags: `git tag -l`

---

## Examples

### Example 1: Bug Fix Release

```bash
# Current version: 1.0.0

# Make bug fixes
git add .
git commit -m "fix: correct calculation error"

# Create patch release
npm run release:patch
# ✅ Version bumped to 1.0.1
# ✅ Commit created: "Release v1.0.1"
# ✅ Tag created: v1.0.1

# Push to GitHub
npm run push:tags
# ✅ Pushed to GitHub
# ✅ CI/CD triggered
# ✅ Docker images built
```

### Example 2: Feature Release

```bash
# Current version: 1.0.1

# Add new feature
git add .
git commit -m "feat: add export functionality"
git commit -m "feat: add user preferences"

# Create minor release
npm run release:minor
# ✅ Version bumped to 1.1.0
# ✅ Commit created: "Release v1.1.0"
# ✅ Tag created: v1.1.0

# Optional: Update changelog
npm run changelog

# Push everything
npm run push:tags
```

### Example 3: Breaking Change Release

```bash
# Current version: 1.1.0

# Make breaking changes
git add .
git commit -m "feat!: redesign API endpoints"
git commit -m "BREAKING CHANGE: remove deprecated methods"

# Create major release
npm run release:major
# ✅ Version bumped to 2.0.0
# ✅ Commit created: "Release v2.0.0"
# ✅ Tag created: v2.0.0

# Push to GitHub
npm run push:tags
```

### Example 4: Manual Version Control

```bash
# Only bump version without committing
npm run version:patch
# ✅ Version updated in all package.json files

# Make additional changes
git add .
git commit -m "chore: update dependencies"

# Manually create tag
git tag v1.0.2

# Push manually
git push origin mathub-vite --tags
```

---

## Commit Message Convention

### Conventional Commits Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation only
- **style**: Formatting, missing semicolons, etc.
- **refactor**: Code restructuring
- **perf**: Performance improvements
- **test**: Adding tests
- **chore**: Maintenance tasks
- **ci**: CI/CD changes

### Examples

```bash
# Feature
git commit -m "feat(abacus): add timer settings"

# Bug fix
git commit -m "fix(api): correct GraphQL query response"

# Breaking change
git commit -m "feat(auth)!: implement JWT authentication

BREAKING CHANGE: Old session-based auth is removed"

# Documentation
git commit -m "docs: update API documentation"

# Multiple commits
git commit -m "feat(dashboard): add performance charts"
git commit -m "test(dashboard): add chart component tests"
git commit -m "docs(dashboard): update dashboard guide"
```

---

## Automation Details

### version:sync Script

Automatically synchronizes version across all package.json files:

```javascript
// Reads root version
const rootVersion = require("./package.json").version;

// Updates server/package.json
const serverPkg = require("./server/package.json");
serverPkg.version = rootVersion;
fs.writeFileSync("./server/package.json", JSON.stringify(serverPkg, null, 2));

// Updates client/package.json
const clientPkg = require("./client/package.json");
clientPkg.version = rootVersion;
fs.writeFileSync("./client/package.json", JSON.stringify(clientPkg, null, 2));
```

### release:commit Script

Automates the release process:

```javascript
// Get current version
const version = require("./package.json").version;

// Stage all changes
execSync("git add .");

// Create release commit
execSync(`git commit -m "Release v${version}"`);

// Create version tag
execSync(`git tag v${version}`);

// Inform user
console.log("✅ Created commit and tag v" + version);
console.log("Run: npm run push:tags");
```

---

## GitHub Actions Integration

### Triggering Docker Builds

When you push tags, the Docker workflow automatically:

1. **Detects version tag** (e.g., v1.0.0)
2. **Builds Docker image** for multiple platforms
3. **Tags image** with:
   - `v1.0.0` (exact version)
   - `v1.0` (minor version)
   - `v1` (major version)
   - `latest` (if main branch)
4. **Pushes to** GitHub Container Registry

### Workflow Files

- `.github/workflows/ci-cd.yml` - Tests on every push
- `.github/workflows/docker-build-push.yml` - Builds on tag push

---

## Troubleshooting

### Version Mismatch

If versions get out of sync:

```bash
# Re-sync versions
npm run version:sync
```

### Git Issues

**Uncommitted changes:**

```bash
# Stash changes
git stash

# Run release
npm run release:patch

# Apply stashed changes
git stash pop
```

**Tag already exists:**

```bash
# Delete local tag
git tag -d v1.0.0

# Delete remote tag
git push origin :refs/tags/v1.0.0

# Recreate tag
npm run release:patch
npm run push:tags
```

**Push failed:**

```bash
# Check remote
git remote -v

# Ensure you're on correct branch
git branch

# Try pushing manually
git push origin mathub-vite --tags
```

### CI/CD Not Triggering

**Check workflow file:**

```bash
# Verify workflow exists
ls -la .github/workflows/

# Check workflow syntax
cat .github/workflows/docker-build-push.yml
```

**Verify tag pushed:**

```bash
# List remote tags
git ls-remote --tags origin

# Check if tag exists
git tag -l
```

---

## Best Practices

### Before Release

1. ✅ **Run tests**: `npm run test`
2. ✅ **Build locally**: `npm run build`
3. ✅ **Review changes**: `git status` and `git diff`
4. ✅ **Update CHANGELOG**: `npm run changelog`
5. ✅ **Commit all changes**: `git add . && git commit -m "..."`

### During Release

1. ✅ **Choose correct version bump**: patch/minor/major
2. ✅ **Use release command**: `npm run release:*`
3. ✅ **Review commit and tag**: `git log -1` and `git tag -l`
4. ✅ **Push with tags**: `npm run push:tags`

### After Release

1. ✅ **Monitor CI/CD**: Check GitHub Actions
2. ✅ **Verify Docker images**: Check Packages tab
3. ✅ **Test deployment**: Pull and run new image
4. ✅ **Update documentation**: If needed
5. ✅ **Announce release**: If significant changes

---

## Version History

You can view all versions and tags:

```bash
# List all tags
git tag -l

# Show tag details
git show v1.0.0

# View version history
git log --oneline --decorate --tags

# Compare versions
git diff v1.0.0 v1.1.0
```

---

## Quick Command Reference

| Command                 | Action             | When to Use                |
| ----------------------- | ------------------ | -------------------------- |
| `npm run version:patch` | Bump patch version | Bug fixes                  |
| `npm run version:minor` | Bump minor version | New features               |
| `npm run version:major` | Bump major version | Breaking changes           |
| `npm run release:patch` | Full patch release | Ready to release fixes     |
| `npm run release:minor` | Full minor release | Ready to release features  |
| `npm run release:major` | Full major release | Ready for breaking changes |
| `npm run push:tags`     | Push code and tags | After release              |
| `npm run changelog`     | Generate changelog | Before release             |

---

## Support

For issues or questions:

- Check this documentation
- Review `.github/workflows/README.md`
- Check GitHub Actions logs
- Open an issue on GitHub

---

**Last Updated:** November 1, 2025  
**Current Version:** 1.0.0  
**Branch:** mathub-vite
