import type { Palette } from "../components/drawing/types";
import { areCanvasDimensions } from "../components/drawing/dimensions";
import { isPalette } from "../components/drawing/palettes";
import { isWordPool } from "./wordPool";

const defaultPalette: Palette = {
    "#2c302e": [44, 48, 46, 255],
    "#474a48": [71, 74, 72, 255],
    "#909590": [144, 149, 144, 255],
    "#9ae19d": [154, 225, 157, 255],
    "#537a5a": [83, 122, 90, 255],
};

const defaultWordPool = [
    "sun", 
    "moon", 
    "star", 
    "cloud", 
    "tree", 
    "river", 
    "mountain", 
    "flower", 
    "bird", 
    "fish"
];
    
const defaultPromptText = "Graphite Green";
const defaultWidth = 64;
const defaultHeight = 64;

export function generateDaily(promptDate: string) {

    const generatedDaily = {
        promptDate,
        promptText: defaultPromptText,
        palette: defaultPalette,
        wordPool: defaultWordPool,
        width: defaultWidth,
        height: defaultHeight
    };

    if (!isPalette(generatedDaily.palette)) {
        throw new Error("Generated palette is invalid");
    }

    if (!isWordPool(generatedDaily.wordPool)) {
        throw new Error("Generated word pool is invalid");
    }

    if (!areCanvasDimensions(generatedDaily.width, generatedDaily.height)) {
        throw new Error("Generated canvas dimensions are invalid");
    }

    return generatedDaily;
}