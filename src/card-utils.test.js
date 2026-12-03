import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAX_UPLOAD_BYTES,
  exportFilename,
  formatStat,
  slugify,
  validateImageFile,
  verifyImageFile,
} from "./card-utils";

afterEach(() => {
  vi.unstubAllGlobals();
});

const imageFile = (size = 1024 * 1024, type = "image/png") => ({
  name: "portrait.png",
  type,
  size,
});

describe("slugify", () => {
  it("removes accents and punctuation", () => {
    expect(slugify("Cléopâtre VII")).toBe("cleopatre-vii");
  });

  it("falls back to card for an empty name", () => {
    expect(slugify("   ")).toBe("card");
  });
});

describe("exportFilename", () => {
  it("uses the rarity and the slugified name", () => {
    expect(exportFilename({ rarity: "ur", name: "Albert Einstein" })).toBe(
      "wikimasters-ur-albert-einstein.png",
    );
  });
});

describe("validateImageFile", () => {
  it("rejects a missing file", () => {
    expect(validateImageFile(null)).toMatch(/choose an image/i);
  });

  it("rejects a non-image file", () => {
    expect(validateImageFile(imageFile(1024, "text/plain"))).toMatch(/image file/i);
  });

  it("rejects files over 20 MB", () => {
    expect(validateImageFile(imageFile(MAX_UPLOAD_BYTES + 1))).toMatch(/20 MB/i);
  });

  it("accepts a normal image", () => {
    expect(validateImageFile(imageFile())).toBeNull();
  });
});

describe("verifyImageFile", () => {
  it("accepts an image the browser can decode", async () => {
    const close = vi.fn();
    const createImageBitmap = vi.fn(async () => ({ close }));
    vi.stubGlobal("createImageBitmap", createImageBitmap);

    await expect(verifyImageFile(imageFile())).resolves.toBe(true);
    expect(createImageBitmap).toHaveBeenCalled();
    expect(close).toHaveBeenCalled();
  });

  it("rejects corrupt image data", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn(async () => Promise.reject(new Error("bad data"))));

    await expect(verifyImageFile(imageFile())).resolves.toBe(false);
  });

  it("passes through when the browser has no decoder", async () => {
    vi.stubGlobal("createImageBitmap", undefined);

    await expect(verifyImageFile(imageFile())).resolves.toBe(true);
  });
});

describe("formatStat", () => {
  it("groups thousands the French way", () => {
    expect(formatStat(7470)).toMatch(/^7[\s\u00a0\u202f]470$/);
  });

  it("keeps small values unchanged", () => {
    expect(formatStat(12)).toBe("12");
  });
});
