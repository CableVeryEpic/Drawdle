export type Tool = "paint" | "fill" | "erase";
export type BrushSize = 1 | 3 | 5;
export type Rgba = [number, number, number, number];
export type Point = { x: number; y: number };
export type Palette = Record<string, Rgba>;
export type PixelDataRle = {
  version: 1;
  width: number;
  height: number;
  palette: string[];
  runs: [number, number][];
};
