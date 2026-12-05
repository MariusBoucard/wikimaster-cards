import { describe, expect, it } from "vitest";
import {
  createFraming,
  computePortraitLayout,
  normalizeFraming,
  nudgeFraming,
  panFraming,
  portraitImageStyle,
  rotateFraming,
} from "./portrait";

const frame = { containerWidth: 200, containerHeight: 126 };

describe("framing state", () => {
  it("starts centered, unrotated and at cover zoom", () => {
    expect(createFraming()).toEqual({
      rotation: 0,
      zoom: 1,
      positionX: 50,
      positionY: 50,
    });
  });

  it("normalizes rotation, zoom and positions", () => {
    expect(normalizeFraming({ rotation: -90, zoom: 9, positionX: -5, positionY: 130 })).toEqual({
      rotation: 270,
      zoom: 4,
      positionX: 0,
      positionY: 100,
    });
    expect(normalizeFraming({ rotation: 45, zoom: 0.2 })).toEqual({
      rotation: 0,
      zoom: 1,
      positionX: 50,
      positionY: 50,
    });
  });

  it("rotates by 90 degrees and recenters the image", () => {
    const rotated = rotateFraming({ ...createFraming(), positionX: 10, positionY: 90 }, 1);
    expect(rotated.rotation).toBe(90);
    expect(rotated.positionX).toBe(50);
    expect(rotated.positionY).toBe(50);

    expect(rotateFraming(rotated, -1).rotation).toBe(0);
    expect(rotateFraming(createFraming(), -1).rotation).toBe(270);
  });
});

describe("computePortraitLayout", () => {
  it("scales a landscape image to cover the portrait area", () => {
    const layout = computePortraitLayout({
      naturalWidth: 400,
      naturalHeight: 300,
      framing: createFraming(),
      ...frame,
    });

    expect(layout.scale).toBeCloseTo(0.5);
    expect(layout.renderedWidth).toBeCloseTo(200);
    expect(layout.renderedHeight).toBeCloseTo(150);
    expect(layout.dx).toBeCloseTo(0);
    expect(layout.dy).toBeCloseTo(0);
  });

  it("uses the rotated footprint so a quarter turn still covers the area", () => {
    const layout = computePortraitLayout({
      naturalWidth: 400,
      naturalHeight: 300,
      framing: { ...createFraming(), rotation: 90 },
      ...frame,
    });

    expect(layout.renderedWidth).toBeCloseTo(300 * (200 / 300));
    expect(layout.renderedHeight).toBeCloseTo(400 * (200 / 300));
    expect(layout.renderedWidth).toBeGreaterThanOrEqual(frame.containerWidth);
    expect(layout.renderedHeight).toBeGreaterThanOrEqual(frame.containerHeight);
  });

  it("returns null until the image and frame are measured", () => {
    expect(
      computePortraitLayout({
        naturalWidth: 0,
        naturalHeight: 300,
        framing: createFraming(),
        ...frame,
      }),
    ).toBeNull();
  });

  it("builds a transform that keeps the image centered", () => {
    const layout = computePortraitLayout({
      naturalWidth: 400,
      naturalHeight: 300,
      framing: createFraming(),
      ...frame,
    });
    const style = portraitImageStyle(layout);

    expect(style.width).toBe("400px");
    expect(style.height).toBe("300px");
    expect(style.transform).toBe(
      "translate(-50%, -50%) translate(0px, 0px) rotate(0deg) scale(0.5)",
    );
  });
});

describe("panning", () => {
  const layout = computePortraitLayout({
    naturalWidth: 400,
    naturalHeight: 300,
    framing: { ...createFraming(), zoom: 2 },
    ...frame,
  });

  it("moves the image with the pointer and clamps at the edges", () => {
    // Dragging right moves the image right, revealing more of its left edge.
    const panned = panFraming(createFraming(), layout, 50, 0);
    expect(panned.positionX).toBeCloseTo(25);

    const clamped = panFraming(createFraming(), layout, 10000, 10000);
    expect(clamped.positionX).toBe(0);
    expect(clamped.positionY).toBe(0);
  });

  it("ignores a direction with no panning room", () => {
    const fitted = computePortraitLayout({
      naturalWidth: 400,
      naturalHeight: 300,
      framing: createFraming(),
      ...frame,
    });
    const panned = panFraming(createFraming(), fitted, 40, 0);

    expect(panned.positionX).toBe(50);
  });

  it("nudges with the keyboard and clamps", () => {
    expect(nudgeFraming(createFraming(), 10, -10)).toEqual({
      rotation: 0,
      zoom: 1,
      positionX: 60,
      positionY: 40,
    });
    expect(nudgeFraming(createFraming(), 999, -999)).toEqual({
      rotation: 0,
      zoom: 1,
      positionX: 100,
      positionY: 0,
    });
  });
});
