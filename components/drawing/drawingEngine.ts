import type { Point, Rgba } from "./types";

export function createBlankImageData(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const imageData = ctx.createImageData(width, height);

  for (let i = 0; i < imageData.data.length; i += 4) {
    imageData.data[i] = 255;
    imageData.data[i + 1] = 255;
    imageData.data[i + 2] = 255;
    imageData.data[i + 3] = 255;
  }

  return imageData;
}

export function cloneImageData(imageData: ImageData) {
  return new ImageData(
    new Uint8ClampedArray(imageData.data),
    imageData.width,
    imageData.height,
  );
}

export function getPixelIndex(x: number, y: number, width: number) {
  return (y * width + x) * 4;
}

export function colorsMatch(imageData: ImageData, index: number, color: Rgba) {
  return (
    imageData.data[index] === color[0] &&
    imageData.data[index + 1] === color[1] &&
    imageData.data[index + 2] === color[2] &&
    imageData.data[index + 3] === color[3]
  );
}

export function setPixelAtIndex(imageData: ImageData, index: number, color: Rgba) {
  imageData.data[index] = color[0];
  imageData.data[index + 1] = color[1];
  imageData.data[index + 2] = color[2];
  imageData.data[index + 3] = color[3];
}

export function paintPixel(
  imageData: ImageData,
  x: number,
  y: number,
  color: Rgba,
) {
  if (x < 0 || x >= imageData.width || y < 0 || y >= imageData.height) {
    return;
  }

  setPixelAtIndex(imageData, getPixelIndex(x, y, imageData.width), color);
}

export function stampBrush(
  imageData: ImageData,
  centerX: number,
  centerY: number,
  brushSize: number,
  color: Rgba,
) {
  const radius = Math.floor(brushSize / 2);

  for (let y = centerY - radius; y <= centerY + radius; y++) {
    for (let x = centerX - radius; x <= centerX + radius; x++) {
      const dx = x - centerX;
      const dy = y - centerY;

      if (dx * dx + dy * dy <= radius * radius) {
        paintPixel(imageData, x, y, color);
      }
    }
  }
}

export function paintBetween(
  imageData: ImageData,
  start: Point,
  end: Point,
  brushSize: number,
  color: Rgba,
) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);

  for (let i = 0; i <= steps; i++) {
    const x = Math.round(start.x + (dx * i) / steps);
    const y = Math.round(start.y + (dy * i) / steps);

    stampBrush(imageData, x, y, brushSize, color);
  }
}

export function fillArea(
  imageData: ImageData,
  startX: number,
  startY: number,
  fillColor: Rgba,
) {
  const startIndex = getPixelIndex(startX, startY, imageData.width);
  const targetColor: Rgba = [
    imageData.data[startIndex],
    imageData.data[startIndex + 1],
    imageData.data[startIndex + 2],
    imageData.data[startIndex + 3],
  ];

  if (colorsMatch(imageData, startIndex, fillColor)) {
    return;
  }

  const stack: Point[] = [{ x: startX, y: startY }];

  while (stack.length > 0) {
    const point = stack.pop();

    if (!point) {
      continue;
    }

    const { x, y } = point;

    if (x < 0 || x >= imageData.width || y < 0 || y >= imageData.height) {
      continue;
    }

    const index = getPixelIndex(x, y, imageData.width);

    if (!colorsMatch(imageData, index, targetColor)) {
      continue;
    }

    setPixelAtIndex(imageData, index, fillColor);

    stack.push({ x: x + 1, y });
    stack.push({ x: x - 1, y });
    stack.push({ x, y: y + 1 });
    stack.push({ x, y: y - 1 });
  }
}
