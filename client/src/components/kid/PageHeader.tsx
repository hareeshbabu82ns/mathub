import { ChevronLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

interface Props {
  title: string;
  emoji?: string;
  back?: string | true;
  right?: React.ReactNode;
}

export function PageHeader({ title, emoji, back, right }: Props) {
  const navigate = useNavigate();
  return (
    <div className="mb-4 flex items-center gap-2">
      {back &&
        (back === true ? (
          <button onClick={() => navigate(-1)} className="btn-ghost h-11 w-11 flex items-center justify-center" aria-label="Back">
            <ChevronLeft className="h-6 w-6" />
          </button>
        ) : (
          <Link to={back} className="btn-ghost h-11 w-11 flex items-center justify-center" aria-label="Back">
            <ChevronLeft className="h-6 w-6" />
          </Link>
        ))}
      <h1 className="flex-1 text-2xl sm:text-3xl font-bold truncate">
        {emoji && <span className="mr-2">{emoji}</span>}
        {title}
      </h1>
      {right}
    </div>
  );
}
