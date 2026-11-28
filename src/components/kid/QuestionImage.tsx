import { imageUrl } from "../../lib/images";

/** Picture attached to a manual question (pasted by a grown-up). */
export function QuestionImage({ id, size = "lg", className = "" }: { id?: string | null; size?: "sm" | "lg"; className?: string }) {
  if (!id) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- served from our own API, sizes vary
    <img
      src={imageUrl(id)}
      alt="Question picture"
      loading="lazy"
      className={`rounded-2xl ${className.includes("mx-0") ? "" : "mx-auto"} border-2 bg-white object-contain ${size === "lg" ? "max-h-[38dvh] w-auto max-w-full" : "max-h-24 max-w-40"} ${className}`}
    />
  );
}
