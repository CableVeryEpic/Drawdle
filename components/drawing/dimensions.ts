export const MAX_CANVAS_DIMENSION = 64;
export const MIN_CANVAS_DIMENSION = 8;

export function isCanvasDimension(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_CANVAS_DIMENSION &&
    value <= MAX_CANVAS_DIMENSION
  );
}

export function areCanvasDimensions(width: unknown, height: unknown) {
  return isCanvasDimension(width) && isCanvasDimension(height);
}
