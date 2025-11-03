import { Link, useLocation } from "react-router-dom";
import { ModeToggle } from "./mode-toggle";
import {
  Home,
  Calculator,
  Grid3x3,
  Grid2x2,
  Settings as SettingsIcon,
} from "lucide-react";

export function Navigation() {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="border-b bg-card">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              MathHub
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            <Link
              to="/"
              className={`px-4 py-2 rounded-md transition-colors flex items-center space-x-2 ${
                isActive("/")
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-accent/50"
              }`}
            >
              <Home className="h-4 w-4" />
              <span>Home</span>
            </Link>
            <Link
              to="/arithmetic"
              className={`px-4 py-2 rounded-md transition-colors flex items-center space-x-2 ${
                isActive("/arithmetic")
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-accent/50"
              }`}
            >
              <Calculator className="h-4 w-4" />
              <span>Arithmetic</span>
            </Link>
            <Link
              to="/abacus"
              className={`px-4 py-2 rounded-md transition-colors flex items-center space-x-2 ${
                isActive("/abacus")
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-accent/50"
              }`}
            >
              <Grid3x3 className="h-4 w-4" />
              <span>Abacus</span>
            </Link>
            <Link
              to="/sudoku"
              className={`px-4 py-2 rounded-md transition-colors flex items-center space-x-2 ${
                isActive("/sudoku")
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-accent/50"
              }`}
            >
              <Grid2x2 className="h-4 w-4" />
              <span>Sudoku</span>
            </Link>
            <Link
              to="/settings"
              className={`px-4 py-2 rounded-md transition-colors flex items-center space-x-2 ${
                isActive("/settings")
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-accent/50"
              }`}
            >
              <SettingsIcon className="h-4 w-4" />
              <span>Settings</span>
            </Link>
            <div className="ml-4">
              <ModeToggle />
            </div>
          </div>

          {/* Mobile Theme Toggle */}
          <div className="md:hidden">
            <ModeToggle />
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="flex md:hidden mt-3 space-x-2 overflow-x-auto pb-2">
          <Link
            to="/"
            className={`px-3 py-2 rounded-md text-sm whitespace-nowrap transition-colors flex items-center space-x-2 ${
              isActive("/")
                ? "bg-accent text-accent-foreground"
                : "hover:bg-accent/50"
            }`}
          >
            <Home className="h-4 w-4" />
            <span>Home</span>
          </Link>
          <Link
            to="/arithmetic"
            className={`px-3 py-2 rounded-md text-sm whitespace-nowrap transition-colors flex items-center space-x-2 ${
              isActive("/arithmetic")
                ? "bg-accent text-accent-foreground"
                : "hover:bg-accent/50"
            }`}
          >
            <Calculator className="h-4 w-4" />
            <span>Arithmetic</span>
          </Link>
          <Link
            to="/abacus"
            className={`px-3 py-2 rounded-md text-sm whitespace-nowrap transition-colors flex items-center space-x-2 ${
              isActive("/abacus")
                ? "bg-accent text-accent-foreground"
                : "hover:bg-accent/50"
            }`}
          >
            <Grid3x3 className="h-4 w-4" />
            <span>Abacus</span>
          </Link>
          <Link
            to="/sudoku"
            className={`px-3 py-2 rounded-md text-sm whitespace-nowrap transition-colors flex items-center space-x-2 ${
              isActive("/sudoku")
                ? "bg-accent text-accent-foreground"
                : "hover:bg-accent/50"
            }`}
          >
            <Grid2x2 className="h-4 w-4" />
            <span>Sudoku</span>
          </Link>
          <Link
            to="/settings"
            className={`px-3 py-2 rounded-md text-sm whitespace-nowrap transition-colors flex items-center space-x-2 ${
              isActive("/settings")
                ? "bg-accent text-accent-foreground"
                : "hover:bg-accent/50"
            }`}
          >
            <SettingsIcon className="h-4 w-4" />
            <span>Settings</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
