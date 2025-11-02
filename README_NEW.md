# MathHub - Fresh Stack Migration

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

## 🛠️ Setup & Development

### Prerequisites

- Node.js 18+ and npm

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

## 📖 Documentation

- [TanStack Query Docs](https://tanstack.com/query/latest)
- [shadcn/ui Components](https://ui.shadcn.com)
- [Prisma Docs](https://www.prisma.io/docs)
- [Vite Docs](https://vitejs.dev)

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
