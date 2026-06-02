import type { Palette, Rgba } from "./types";

export const BACKGROUND_HEX = "#ffffff";
export const BACKGROUND_RGBA: Rgba = [255, 255, 255, 255];

export const DEFAULT_PALETTE: Palette = {
  "#2c302e": [44, 48, 46, 255],
  "#474a48": [71, 74, 72, 255],
  "#909590": [144, 149, 144, 255],
  "#9AE19D": [154, 225, 157, 255],
  "#537A5A": [83, 122, 90, 255],
};

function isHexColor(value: string) {
  return /^#[0-9a-f]{6}$/i.test(value);
}

function isRgba(value: unknown): value is Rgba {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every(
      (channel) =>
        Number.isInteger(channel) && channel >= 0 && channel <= 255,
    )
  );
}

export function isPalette(value: unknown): value is Palette {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const entries = Object.entries(value);

  return (
    entries.length > 0 &&
    entries.length <= 32 &&
    entries.every(([hex, color]) => isHexColor(hex) && isRgba(color))
  );
}

export function getEncodedPaletteHexes(palette: Palette) {
  return [
    BACKGROUND_HEX,
    ...Object.keys(palette).map((hex) => hex.toLowerCase()),
  ];
}
