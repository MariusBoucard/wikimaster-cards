export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export function formatStat(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("fr-FR") : "0";
}

export function slugify(value) {
  const slug = String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "card";
}

export function exportFilename({ rarity, name }) {
  return `wikimasters-${rarity}-${slugify(name)}.png`;
}

export function validateImageFile(file) {
  if (!file) return "Choose an image file.";
  if (!file.type?.startsWith("image/")) return "Please choose an image file.";
  if (file.size > MAX_UPLOAD_BYTES) return "Image must be 20 MB or smaller.";
  return null;
}

export async function verifyImageFile(file) {
  if (typeof globalThis.createImageBitmap !== "function") return true;

  try {
    const bitmap = await globalThis.createImageBitmap(file);
    bitmap?.close?.();
    return true;
  } catch {
    return false;
  }
}
