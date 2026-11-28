import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Lock, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { useKid } from "../../lib/profile-context";
import { gradeShort } from "../../lib/kid";
import { isMuted, setMuted } from "../../lib/sfx";

const TABS = [
  { to: "/", label: "Home", emoji: "🏠", end: true },
  { to: "/play", label: "Games", emoji: "🎮" },
  { to: "/tests", label: "Tests", emoji: "📝" },
  { to: "/me", label: "Me", emoji: "⭐" },
];

/** Routes where the kid is mid-activity: hide chrome to avoid stray taps. */
const FOCUS_ROUTES = /^\/(play\/[^/]+|tests\/(quick|custom|generated)|grownups\/tests|sudoku)/;

export function AppShell() {
  const { profile } = useKid();
  const { pathname } = useLocation();
  const [muted, setMutedState] = useState(isMuted);
  const focus = FOCUS_ROUTES.test(pathname);

  return (
    <div className="min-h-dvh flex flex-col">
      {!focus && (
        <header className="sticky top-0 z-30 bg-background/85 backdrop-blur border-b-2">
          <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
            <Link to="/profiles" className="flex items-center gap-2 rounded-full bg-card border-2 pl-1 pr-3 py-1 active:scale-95 transition">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-2xl">
                {profile?.avatar ?? "👋"}
              </span>
              <span className="font-semibold max-w-[8rem] truncate">{profile?.name ?? "Who's playing?"}</span>
              {profile && (
                <span className="rounded-full bg-primary px-2 text-xs font-bold text-primary-foreground">
                  {gradeShort(profile.grade)}
                </span>
              )}
            </Link>
            <div className="flex-1" />
            <button
              onClick={() => {
                setMuted(!muted);
                setMutedState(!muted);
              }}
              className="btn-ghost h-10 w-10 flex items-center justify-center"
              aria-label={muted ? "Unmute sounds" : "Mute sounds"}
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <Link to="/grownups" className="btn-ghost h-10 w-10 flex items-center justify-center" aria-label="Grown-ups area">
              <Lock className="h-5 w-5" />
            </Link>
          </div>
        </header>
      )}

      <main className={`mx-auto w-full max-w-3xl flex-1 px-4 ${focus ? "py-3" : "pt-4 pb-28"}`}>
        <Outlet />
      </main>

      {!focus && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t-2 bg-card/95 backdrop-blur safe-bottom">
          <div className="mx-auto grid max-w-3xl grid-cols-4 px-2 pt-1.5">
            {TABS.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-xs font-semibold transition ${
                    isActive ? "bg-primary-soft text-primary-deep dark:text-primary" : "text-muted-foreground"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`text-2xl transition-transform ${isActive ? "scale-110" : ""}`}>{t.emoji}</span>
                    {t.label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
