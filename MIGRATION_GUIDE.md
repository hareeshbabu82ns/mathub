# Logic Migration Guide

This guide outlines how to migrate the remaining business logic from the `legacy/` folder to the new implementation.

## ✅ Already Migrated

### Server

- ✅ Express server setup with TypeScript
- ✅ Prisma ORM with SQLite
- ✅ REST API endpoints for Tests
- ✅ REST API endpoints for TestSettings
- ✅ REST API endpoints for PushSubscriptions
- ✅ Database schema (SQLite equivalent of MongoDB)
- ✅ Type definitions for all models

### Client

- ✅ Vite + React + TypeScript setup
- ✅ TanStack Query integration
- ✅ Tailwind CSS + shadcn/ui setup
- ✅ Routing with React Router v6
- ✅ API client with Axios
- ✅ Query hooks for Tests and TestSettings
- ✅ Basic page structure (Dashboard, ArithmeticTest, AbacusTest, Settings)
- ✅ Type definitions

## 🚧 Needs Migration

### 1. Arithmetic Test Logic

**Source**: `legacy/client/src/pages/ArithmeticTest/`

#### Files to Port:

- `ArithmeticSettings.jsx` → Migrate to `client/src/pages/ArithmeticTest/Settings.tsx`
- `ArithmeticTestLayout.jsx` → Migrate to `client/src/pages/ArithmeticTest/TestLayout.tsx`
- `ArithmeticTestSummary.jsx` → Already exists in legacy as `components/ArithmeticTestSummary.js`

#### Key Features:

1. **Test Configuration UI**

   - Operations selection (add, subtract, multiply, divide)
   - Difficulty settings
   - Time limits
   - Question count

2. **Test Execution**

   - Question generation
   - Timer countdown
   - Answer input and validation
   - Progress tracking

3. **Test Summary**
   - Score calculation
   - Time statistics
   - Chart visualizations (using Recharts - already in legacy)

#### Implementation Steps:

```typescript
// 1. Create types
interface ArithmeticSettings {
  includingOperations: string[];
  maxDigits: number;
  totalQuestions: number;
  timeLimit: number;
  // ... other settings
}

// 2. Create question generator
// Port from legacy/client/src/utils/arithmetic_utils.js (if exists)

// 3. Create test components
// - SettingsForm (use shadcn/ui form components)
// - TestView (question display + answer input)
// - SummaryView (stats + charts)

// 4. Use TanStack Query mutations
const { mutate: createTest } = useCreateTest();
const { mutate: saveSettings } = useSaveTestSetting();
```

### 2. Abacus Test Logic

**Source**: `legacy/client/src/pages/AbacusTest/`

#### Files to Port:

- `AbacusSettings.jsx` → Migrate to `client/src/pages/AbacusTest/Settings.tsx`
- `AbacusTestLayout.jsx` → Migrate to `client/src/pages/AbacusTest/TestLayout.tsx`
- Question generation utilities

#### Key Features:

1. **Abacus Visualization**

   - Number display timing
   - Flash cards
   - Mental math practice

2. **Test Configuration**

   - Number count
   - Digits per number
   - Display timing
   - Time limits

3. **Test Execution**
   - Sequential number display
   - Answer input
   - Timer management
   - Summary generation

#### Implementation Steps:

```typescript
// 1. Port abacus utilities
// From: legacy/client/src/lib/abacus_utils.ts
// To: client/src/lib/abacus-utils.ts

// 2. Create abacus components
// - NumberFlash (displays numbers sequentially)
// - AbacusSettings (configuration form)
// - AbacusTest (test execution)

// 3. Maintain existing test utilities
// The abacus_utils.ts already has generateAbacusNumbers() and other helpers
```

### 3. Countdown Timer Hook

**Source**: `legacy/client/src/hooks/CountDownTimer.ts`

**Target**: `client/src/hooks/use-countdown-timer.ts`

This is a crucial hook used by both test types.

```typescript
// Already implemented in legacy - just needs copying with minor updates
export interface CountDownTimerState {
  timeLeft: number;
  isRunning: boolean;
  isPaused: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
}

export function useCountDownTimer(
  initialTime: number,
  onComplete?: () => void
): CountDownTimerState {
  // Implementation from legacy
}
```

### 4. Speech Synthesis Hook

**Source**: `legacy/client/src/hooks/useSpeechSynthesis.tsx`

**Target**: `client/src/hooks/use-speech-synthesis.ts`

Used for audio feedback during tests.

```typescript
export interface SpeechSynthesisHook {
  speak: (text: string) => void;
  cancel: () => void;
  isSpeaking: boolean;
  isSupported: boolean;
}

export function useSpeechSynthesis(): SpeechSynthesisHook {
  // Port from legacy
}
```

### 5. Test Utilities

**Source**: `legacy/client/src/lib/`

#### Files to Port:

1. **abacus_utils.ts** (Already there - needs copying)

   - `generateAbacusNumbers()`
   - Question generation logic
   - Answer validation

2. **Arithmetic utilities** (if they exist separately)
   - Question generation for different operations
   - Difficulty calculation
   - Answer validation

**Target**: `client/src/lib/test-utils.ts`

### 6. Theme Provider

**Source**: `legacy/client/src/components/theme-provider.tsx`

**Target**: `client/src/components/theme-provider.tsx`

The legacy client already has theme support. Port it:

```typescript
// Uses next-themes library
import { ThemeProvider as NextThemesProvider } from "next-themes";

// Already set up in Tailwind with dark mode support
```

### 7. Mode Toggle Component

**Source**: `legacy/client/src/components/mode-toggle.tsx`

**Target**: `client/src/components/mode-toggle.tsx`

Dark/light mode toggle button.

### 8. Additional UI Components

Port from legacy using shadcn/ui equivalents:

1. **LoadingSpinner** → Use shadcn/ui Spinner
2. **EmptyPageContent** → Custom component
3. **TimerCircleSlider** → Port or use shadcn/ui Progress
4. **WithLoaderErrorOverlay** → Create HOC with shadcn/ui components

### 9. Charts and Visualizations

**Source**: `legacy/client/src/components/`

Legacy uses Recharts (already a dependency). Port:

1. `ArithmeticTestPieChart.js` → Use Recharts PieChart
2. `ArithmeticTestStackedBarChart.js` → Use Recharts BarChart
3. `TestTimeBarChart.js` → Use Recharts BarChart

### 10. Settings Page Implementation

**Source**: `legacy/client/src/pages/settings/`

Implement full settings management:

1. **General Settings**

   - Theme toggle
   - Language (if applicable)
   - Notifications preferences

2. **Test Settings**
   - Per test type configuration
   - Default values
   - Save/Reset functionality

### 11. Dashboard Enhancements

Add to existing Dashboard:

1. **Statistics Cards**

   - Total tests taken
   - Average score
   - Recent performance trend

2. **Charts**

   - Performance over time
   - Score distribution
   - Test type breakdown

3. **Quick Actions**
   - Start test buttons
   - View recent tests
   - Settings shortcuts

## 📋 Migration Checklist

### Priority 1 (Core Functionality)

- [ ] Copy `abacus_utils.ts` from legacy
- [ ] Port `CountDownTimer` hook
- [ ] Implement Arithmetic test settings form
- [ ] Implement Arithmetic test execution
- [ ] Implement Abacus test settings form
- [ ] Implement Abacus test execution
- [ ] Port test summary components

### Priority 2 (Enhanced UX)

- [ ] Port theme provider and mode toggle
- [ ] Add speech synthesis support
- [ ] Implement loading states
- [ ] Add error boundaries
- [ ] Port chart components

### Priority 3 (Polish)

- [ ] Complete settings page
- [ ] Enhanced dashboard with charts
- [ ] Add animations and transitions
- [ ] Implement keyboard shortcuts
- [ ] Add help/tutorial modals

## 🔄 Migration Pattern

For each feature, follow this pattern:

```typescript
// 1. Identify the legacy code location
// legacy/client/src/pages/SomeFeature/

// 2. Create equivalent in new structure
// client/src/pages/SomeFeature/

// 3. Update imports
// - Old: import { something } from '../components/...'
// - New: import { something } from '@/components/...'

// 4. Replace API calls
// - Old: GraphQL queries with Apollo Client
// - New: REST API with TanStack Query

// Example:
// Old:
const { data } = useQuery(GET_TESTS);

// New:
const { data: tests } = useTests();

// 5. Replace UI components
// - Old: Material-UI or custom components
// - New: shadcn/ui components

// 6. Update styling
// - Old: Inline styles or CSS modules
// - New: Tailwind CSS classes

// 7. Test the migrated feature
// - Verify functionality matches legacy
// - Test edge cases
// - Check responsive design
```

## 🧪 Testing Strategy

For each migrated feature:

1. **Manual Testing**

   - Test all user flows
   - Compare with legacy behavior
   - Test on different screen sizes

2. **Cross-browser Testing**

   - Chrome
   - Firefox
   - Safari
   - Mobile browsers

3. **Data Migration Testing**
   - Ensure new API handles data correctly
   - Test with various input combinations
   - Verify calculations match legacy

## 📝 Notes

### Key Differences to Remember

1. **GraphQL → REST**

   - Change queries to HTTP requests
   - Update cache invalidation logic
   - Use TanStack Query instead of Apollo Client

2. **MongoDB → SQLite**

   - UUIDs instead of MongoDB ObjectIds
   - String fields for JSON data
   - Type checking remains the same

3. **Material-UI → shadcn/ui**

   - Replace MUI components with shadcn/ui
   - Use Tailwind for styling
   - Maintain similar look and feel

4. **Create React App → Vite**
   - Faster dev server
   - Different build output
   - Environment variables: `REACT_APP_*` → `VITE_*`

## 🎯 Success Criteria

Migration is complete when:

- [ ] All test types work identically to legacy
- [ ] All settings can be configured and saved
- [ ] Dashboard shows accurate statistics
- [ ] No loss of functionality
- [ ] Performance is equal or better
- [ ] Code is properly typed with TypeScript
- [ ] Tests pass (when implemented)
- [ ] Documentation is updated

## 🔗 Resources

- [TanStack Query Docs](https://tanstack.com/query/latest)
- [shadcn/ui Components](https://ui.shadcn.com/)
- [Tailwind CSS Docs](https://tailwindcss.com/)
- [React Router v6](https://reactrouter.com/)
- [Prisma Docs](https://www.prisma.io/docs/)

---

**Remember**: The `legacy/` folder is your reference. Don't modify it - use it as a guide for what to build in the new structure.
