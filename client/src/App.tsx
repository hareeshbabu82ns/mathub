import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Navigation } from "./components/Navigation";
import Dashboard from "./pages/Dashboard";
import ArithmeticTest from "./pages/ArithmeticTest";
import AbacusTest from "./pages/AbacusTest";
import SudokuTest from "./pages/SudokuTest";
import Settings from "./pages/Settings";
import TestDetail from "./pages/TestDetail";

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-background">
        <Navigation />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/arithmetic" element={<ArithmeticTest />} />
          <Route path="/abacus" element={<AbacusTest />} />
          <Route path="/sudoku" element={<SudokuTest />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/test/:id" element={<TestDetail />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
