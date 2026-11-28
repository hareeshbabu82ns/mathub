/** Standard 0–3 star rating from a 0..1 ratio. */
export const starsFor = (ratio: number) =>
  ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : ratio > 0 ? 1 : 0;
