import type { Palette, PixelDataRle, Rgba } from "./types";

const BACKGROUND_HEX = "#ffffff";
const BACKGROUND_RGBA: Rgba = [255, 255, 255, 255];

function normalizeHex(hex: string) {
  return hex.toLowerCase();
}

function rgbaKey(color: Rgba) {
  return color.join(",");
}

function imageDataColorKey(imageData: ImageData, index: number) {
  return [
    imageData.data[index],
    imageData.data[index + 1],
    imageData.data[index + 2],
    imageData.data[index + 3],
  ].join(",");
}

export function encodeImageDataToRle(
  imageData: ImageData,
  palette: Palette,
): PixelDataRle {
  const encodedPalette = [
    BACKGROUND_HEX,
    ...Object.keys(palette).map((hex) => normalizeHex(hex)),
  ];
  const colorIndexes = new Map<string, number>([
    [rgbaKey(BACKGROUND_RGBA), 0],
  ]);

  Object.values(palette).forEach((color, index) => {
    colorIndexes.set(rgbaKey(color), index + 1);
  });

  const runs: [number, number][] = [];

  for (let index = 0; index < imageData.data.length; index += 4) {
    const colorIndex = colorIndexes.get(imageDataColorKey(imageData, index));

    if (colorIndex === undefined) {
      throw new Error("Canvas contains a color outside the current palette.");
    }

    const previousRun = runs[runs.length - 1];

    if (previousRun && previousRun[0] === colorIndex) {
      previousRun[1] += 1;
    } else {
      runs.push([colorIndex, 1]);
    }
  }

  return {
    version: 1,
    width: imageData.width,
    height: imageData.height,
    palette: encodedPalette,
    runs,
  };
}

export function createScaledPngBlob(
  sourceCanvas: HTMLCanvasElement,
  scale: number,
) {
  return new Promise<Blob>((resolve, reject) => {
    const exportCanvas = document.createElement("canvas");
    const exportContext = exportCanvas.getContext("2d");

    if (!exportContext) {
      reject(new Error("Could not create export canvas."));
      return;
    }

    exportCanvas.width = sourceCanvas.width * scale;
    exportCanvas.height = sourceCanvas.height * scale;
    exportContext.imageSmoothingEnabled = false;
    exportContext.drawImage(sourceCanvas, 0, 0, exportCanvas.width, exportCanvas.height);

    exportCanvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Could not export drawing image."));
        return;
      }

      resolve(blob);
    }, "image/png");
  });
}
