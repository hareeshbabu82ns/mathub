import type { FormEvent } from "react";

interface AnswerInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function AnswerInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
  autoFocus = true,
}: AnswerInputProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <div className="bg-card border rounded-lg p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="answer" className="block text-sm font-medium mb-2">
            Your Answer
          </label>
          <input
            id="answer"
            type="number"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            autoFocus={autoFocus}
            className="w-full px-4 py-3 text-2xl font-semibold bg-background border-2 border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
            placeholder="Enter answer..."
          />
        </div>
      </form>
    </div>
  );
}
