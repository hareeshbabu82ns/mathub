export function Stars({ count, size = "text-4xl" }: { count: number; size?: string }) {
  return (
    <div className={`flex justify-center gap-1 ${size}`} aria-label={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`animate-pop ${i < count ? "" : "opacity-20 grayscale"}`}
          style={{ animationDelay: `${0.15 + i * 0.18}s` }}
        >
          ⭐
        </span>
      ))}
    </div>
  );
}
