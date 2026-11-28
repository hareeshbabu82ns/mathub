/** Registers the offline service worker (production builds only). */
export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production") return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("SW registration failed", e));
  });
  if (document.readyState === "complete") navigator.serviceWorker.register("/sw.js").catch(() => {});
}
