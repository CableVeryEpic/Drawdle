import { DrawingCanvas } from "../components/drawing/DrawingCanvas";
import type { Palette } from "../components/drawing/types";

const dailyPalette: Palette = {
  "#2c302e": [44, 48, 46, 255],
  "#474a48": [71, 74, 72, 255],
  "#909590": [144, 149, 144, 255],
  "#9AE19D": [154, 225, 157, 255],
  "#537A5A": [83, 122, 90, 255],
};

export default function Home() {
  return (
    <>
      <header>
        <h1>DRAWDLE</h1>
      </header>
      <main>
        <DrawingCanvas palette={dailyPalette} />
      </main>
    </>
  );
}
