import { toPng } from "html-to-image";

export async function exportCard({ element }) {
  if (!element) throw new Error("Card frame element is missing.");

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const images = Array.from(element.querySelectorAll("img"));
  await Promise.all(
    images.map((image) =>
      typeof image.decode === "function" ? image.decode().catch(() => {}) : Promise.resolve(),
    ),
  );

  return toPng(element, { pixelRatio: 5, cacheBust: false });
}
