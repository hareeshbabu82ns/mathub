import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/kid/AppShell";
import { useKid } from "./lib/profile-context";
import Home from "./pages/Home";
import Games from "./pages/Games";
import Tests from "./pages/Tests";
import Me from "./pages/Me";
import Profiles from "./pages/Profiles";

// Heavier / less-visited screens are split out of the main bundle.
const GamePlay = lazy(() => import("./pages/GamePlay"));
const QuickTest = lazy(() => import("./pages/QuickTest"));
const CustomTestPlay = lazy(() => import("./pages/CustomTestPlay"));
const GeneratedTest = lazy(() => import("./pages/GeneratedTest"));
const TestDetail = lazy(() => import("./pages/TestDetail"));
const Grownups = lazy(() => import("./pages/Grownups"));
const CustomTestEditor = lazy(() => import("./pages/CustomTestEditor"));
const SudokuTest = lazy(() => import("./pages/SudokuTest"));

/** Sends kids to the "Who's playing?" screen until a profile is picked. */
function RequireProfile({ children }: { children: React.ReactNode }) {
  const { profile, isLoading } = useKid();
  const { pathname } = useLocation();
  if (isLoading)
    return <div className="py-24 text-center text-5xl animate-bounce">🧮</div>;
  if (!profile && !pathname.startsWith("/profiles") && !pathname.startsWith("/grownups"))
    return <Navigate to="/profiles" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <RequireProfile>
        <Suspense fallback={<div className="py-24 text-center text-5xl animate-bounce">🧮</div>}>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<Home />} />
              <Route path="/play" element={<Games />} />
              <Route path="/play/:gameId" element={<GamePlay />} />
              <Route path="/tests" element={<Tests />} />
              <Route path="/tests/quick/:presetId" element={<QuickTest />} />
              <Route path="/tests/custom/:id" element={<CustomTestPlay />} />
              <Route path="/tests/generated" element={<GeneratedTest />} />
              <Route path="/history/:id" element={<TestDetail />} />
              <Route path="/me" element={<Me />} />
              <Route path="/profiles" element={<Profiles />} />
              <Route path="/grownups" element={<Grownups />} />
              <Route path="/grownups/tests/:id" element={<CustomTestEditor />} />
              <Route path="/sudoku" element={<SudokuTest />} />
              {/* legacy URLs */}
              <Route path="/arithmetic" element={<Navigate to="/tests" replace />} />
              <Route path="/settings" element={<Navigate to="/grownups?tab=settings" replace />} />
              <Route path="/test/:id" element={<LegacyTest />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </RequireProfile>
    </BrowserRouter>
  );
}

function LegacyTest() {
  const { pathname } = useLocation();
  return <Navigate to={pathname.replace("/test/", "/history/")} replace />;
}

export default App;
