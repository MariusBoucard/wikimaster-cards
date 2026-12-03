import { beforeEach, describe, expect, it, vi } from "vitest";
import { toPng } from "html-to-image";
import { exportCard } from "./export";

vi.mock("html-to-image", () => ({
  toPng: vi.fn(async () => "data:image/png;base64,abc"),
}));

function makeFrame() {
  const frame = document.createElement("div");
  const first = document.createElement("img");
  const second = document.createElement("img");
  first.decode = vi.fn(() => Promise.resolve());
  second.decode = vi.fn(() => Promise.resolve());
  frame.append(first, second);
  return frame;
}

describe("exportCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("waits for images and renders the frame at 5x", async () => {
    const frame = makeFrame();
    const dataUrl = await exportCard({ element: frame });

    expect(dataUrl).toBe("data:image/png;base64,abc");
    expect(frame.querySelectorAll("img")[0].decode).toHaveBeenCalled();
    expect(frame.querySelectorAll("img")[1].decode).toHaveBeenCalled();
    expect(toPng).toHaveBeenCalledWith(frame, {
      pixelRatio: 5,
      cacheBust: false,
    });
  });

  it("rejects a missing element", async () => {
    await expect(exportCard({ element: null })).rejects.toThrow(/missing/i);
  });
});
