/**
 * Picture answers: a choice (or answer) that is a picture is stored as the
 * string `img:<imageId>`, so it fits the existing string-based question and
 * answer fields and old tests keep working unchanged.
 */
export const IMG_PREFIX = "img:";

export const isImageValue = (v: unknown): v is string => typeof v === "string" && v.startsWith(IMG_PREFIX);
export const imageValue = (id: string) => `${IMG_PREFIX}${id}`;
export const imageIdOf = (v: string) => v.slice(IMG_PREFIX.length);
