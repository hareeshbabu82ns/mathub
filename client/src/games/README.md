# Mini games

Every game is a React component plus one registry entry.

1. Create `list/MyGame.tsx`:

   ```tsx
   import type { GameProps } from "../types";
   import { levelFor, makeFact } from "../../lib/kid";

   export default function MyGame({ grade, onFinish }: GameProps) {
     // scale difficulty with levelFor(grade) / makeFact(grade)
     // when the round ends:
     // onFinish({ score: 7, stars: 2, detail: "7 of 10 right" });
   }
   ```

2. Add an entry to `GAMES` in `registry.ts` (id, title, emoji, howTo, category,
   tint, scoreLabel, optional `lowerIsBetter` / `minGrade` / `maxGrade`,
   `component: lazy(() => import("./list/MyGame"))`).

`GameShell` adds the intro, the level picker, the 3-2-1 countdown, the results screen,
confetti, sounds and per-kid best scores.

Building blocks in `kit/`:
- `ChoiceRounds`: "look, then pick an answer" games over N rounds (see `CountIt.tsx`, ~40 lines)
- `useGameTimer` + `HUD`: timed games with a timer bar and score bubble

Quick-test presets work the same way: append to `TEST_PRESETS` in `lib/presets.ts`.
