import apiClient from "../api/client";

export const imageUrl = (id: string) => `${process.env.NEXT_PUBLIC_API_URL || ""}/api/images/${id}`;

const MAX_DIM = 1280;

/** First image in a paste / drop, if any. */
export function imageFromTransfer(dt: DataTransfer | null): File | null {
  if (!dt) return null;
  for (const item of Array.from(dt.items ?? [])) {
    if (item.kind === "file" && item.type.startsWith("image/")) return item.getAsFile();
  }
  for (const f of Array.from(dt.files ?? [])) if (f.type.startsWith("image/")) return f;
  return null;
}

/**
 * Shrinks big screenshots/photos before upload (max 1280px, WebP) so they
 * load fast on kids' tablets. Small images and GIFs are sent untouched.
 */
async function prepare(file: File): Promise<{ blob: Blob; width?: number; height?: number }> {
  if (file.type === "image/gif") return { blob: file };
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return { blob: file };
  const scale = Math.min(1, MAX_DIM / Math.max(bmp.width, bmp.height));
  const width = Math.round(bmp.width * scale);
  const height = Math.round(bmp.height * scale);
  if (scale === 1 && file.size < 400_000) return { blob: file, width, height };
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
  return { blob: blob ?? file, width, height };
}

export async function uploadImage(file: File): Promise<{ id: string; url: string }> {
  const { blob, width, height } = await prepare(file);
  const form = new FormData();
  form.append("file", blob, file.name || "pasted-image");
  if (width) form.append("width", String(width));
  if (height) form.append("height", String(height));
  const { data } = await apiClient.post<{ id: string; url: string }>("/images", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}
