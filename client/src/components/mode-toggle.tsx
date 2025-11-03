import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";

export function ModeToggle() {
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => {
    if (theme === "light") {
      setTheme("dark");
    } else if (theme === "dark") {
      setTheme("system");
    } else {
      setTheme("light");
    }
  };

  return (
    <button
      onClick={toggleTheme}
      className="inline-flex items-center justify-center rounded-md p-2 hover:bg-accent hover:text-accent-foreground transition-colors"
      aria-label="Toggle theme"
    >
      {theme === "light" && <Sun className="h-5 w-5" />}
      {theme === "dark" && <Moon className="h-5 w-5" />}
      {theme === "system" && (
        <div className="h-5 w-5 flex items-center justify-center">
          <span className="text-xs font-bold">A</span>
        </div>
      )}
      <span className="ml-2 text-sm hidden sm:inline">
        {theme === "light" && "Light"}
        {theme === "dark" && "Dark"}
        {theme === "system" && "Auto"}
      </span>
    </button>
  );
}
