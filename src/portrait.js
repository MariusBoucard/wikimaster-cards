export const DEFAULT_FRAMING = Object.freeze({
  rotation: 0,
  zoom: 1,
  positionX: 50,
  positionY: 50,
});

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

const ROTATIONS = [0, 90, 180, 270];

export function createFraming() {
  return { ...DEFAULT_FRAMING };
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function normalizeFraming(framing = {}) {
  const rotation = ((Number(framing.rotation) || 0) % 360 + 360) % 360;
  const zoom = Number(framing.zoom);
  const positionX = Number(framing.positionX);
  const positionY = Number(framing.positionY);

  return {
    rotation: ROTATIONS.includes(rotation) ? rotation : 0,
    zoom: clamp(Number.isFinite(zoom) ? zoom : DEFAULT_FRAMING.zoom, MIN_ZOOM, MAX_ZOOM),
    positionX: clamp(
      Number.isFinite(positionX) ? positionX : DEFAULT_FRAMING.positionX,
      0,
      100,
    ),
    positionY: clamp(
      Number.isFinite(positionY) ? positionY : DEFAULT_FRAMING.positionY,
      0,
      100,
    ),
  };
}

export function rotateFraming(framing, direction) {
  const current = normalizeFraming(framing);
  const step = direction < 0 ? -90 : 90;

  return {
    ...current,
    rotation: (current.rotation + step + 360) % 360,
    positionX: DEFAULT_FRAMING.positionX,
    positionY: DEFAULT_FRAMING.positionY,
  };
}

/**
 * Layout of a portrait image inside its fixed frame.
 *
 * The image is laid out at its natural size, then rotated and scaled just
 * enough to cover the frame. `positionX`/`positionY` follow the CSS
 * object-position convention: 0 shows the left/top edge, 100 the right/bottom.
 */
export function computePortraitLayout({
  naturalWidth,
  naturalHeight,
  containerWidth,
  containerHeight,
  framing,
}) {
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    !Number.isFinite(containerWidth) ||
    !Number.isFinite(containerHeight) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0 ||
    containerWidth <= 0 ||
    containerHeight <= 0
  ) {
    return null;
  }

  const { rotation, zoom, positionX, positionY } = normalizeFraming(framing);
  const quarterTurn = rotation === 90 || rotation === 270;
  const footprintWidth = quarterTurn ? naturalHeight : naturalWidth;
  const footprintHeight = quarterTurn ? naturalWidth : naturalHeight;

  const coverScale = Math.max(
    containerWidth / footprintWidth,
    containerHeight / footprintHeight,
  );
  const scale = coverScale * zoom;
  const renderedWidth = footprintWidth * scale;
  const renderedHeight = footprintHeight * scale;

  return {
    naturalWidth,
    naturalHeight,
    containerWidth,
    containerHeight,
    rotation,
    scale,
    renderedWidth,
    renderedHeight,
    slackX: Math.max(renderedWidth - containerWidth, 0),
    slackY: Math.max(renderedHeight - containerHeight, 0),
    dx: (0.5 - positionX / 100) * Math.max(renderedWidth - containerWidth, 0),
    dy: (0.5 - positionY / 100) * Math.max(renderedHeight - containerHeight, 0),
    positionX,
    positionY,
    zoom,
  };
}

export function portraitImageStyle(layout) {
  if (!layout) return null;

  return {
    width: `${layout.naturalWidth}px`,
    height: `${layout.naturalHeight}px`,
    transform: [
      "translate(-50%, -50%)",
      `translate(${layout.dx}px, ${layout.dy}px)`,
      `rotate(${layout.rotation}deg)`,
      `scale(${layout.scale})`,
    ].join(" "),
  };
}

/** Convert a drag delta (in frame pixels) into new position percentages. */
export function panFraming(framing, layout, deltaX, deltaY) {
  const current = normalizeFraming(framing);
  if (!layout) return current;

  return {
    ...current,
    positionX:
      layout.slackX > 0
        ? clamp(current.positionX - (deltaX / layout.slackX) * 100, 0, 100)
        : current.positionX,
    positionY:
      layout.slackY > 0
        ? clamp(current.positionY - (deltaY / layout.slackY) * 100, 0, 100)
        : current.positionY,
  };
}

/** Move the image by a percentage of the available panning room (keyboard). */
export function nudgeFraming(framing, stepX, stepY) {
  const current = normalizeFraming(framing);

  return {
    ...current,
    positionX: clamp(current.positionX + stepX, 0, 100),
    positionY: clamp(current.positionY + stepY, 0, 100),
  };
}
