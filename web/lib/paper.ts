import { needsSignIn } from "./api";
import type { Language } from "./strings";

export type Paper = { summary: string; amount: string; due: string; warning?: boolean };

/** Phone photos are large; a smaller JPEG reads just as well and uploads much faster. */
async function shrink(file: File) {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("That file is not a picture this phone can open.");
  });
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The picture could not be prepared."))), "image/jpeg", 0.85));
}

export async function readPaper(file: File, language: Language): Promise<Paper> {
  const res = await fetch(`/api/read?language=${language}`, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: await shrink(file) });
  needsSignIn(res, "/read");
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "The picture could not be sent.");
  return data;
}
