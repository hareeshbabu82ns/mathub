import { imageIdOf, isImageValue } from "../../lib/answers";
import { imageUrl } from "../../lib/images";

/** Shows an answer or choice: plain text, or the picture for `img:<id>` values. */
export function AnswerView({ value, size = "md", className = "" }: { value: string | number; size?: "sm" | "md" | "lg"; className?: string }) {
  if (!isImageValue(value)) return <span className={className}>{String(value)}</span>;
  const h = size === "sm" ? "h-10 max-w-16" : size === "md" ? "h-16 max-w-28" : "h-28 max-w-full sm:h-32";
  return (
    // eslint-disable-next-line @next/next/no-img-element -- served from our own API, sizes vary
    <img src={imageUrl(imageIdOf(value))} alt="Picture answer" loading="lazy" className={`inline-block rounded-xl bg-white object-contain align-middle ${h} ${className}`} />
  );
}
