const canvas = document.getElementById("drawCanvas");
const canvasContainer = document.querySelector(".canvas-container");
const ctx = canvas.getContext("2d");
const toolButtons = document.querySelectorAll(".tool-button");
const brushSizeButtons = document.querySelectorAll(".brush-size-button");
const colorPickerContainer = document.querySelector(".color-picker");
const undoButton = document.querySelector(".undo-button");

ctx.imageSmoothingEnabled = false;

const eraserColor = [255, 255, 255, 255];
const colorButtons = [];
let colors = {};

let imageData = ctx.createImageData(canvas.width, canvas.height);
let isDrawing = false;
let lastPoint = null;

let activeTool;
let activeColor;
let brushSize;

let history = [];

function resizeCanvasDisplay() {
    const containerWidth = window.innerWidth * 0.45;
    const isLandscape = canvas.width > canvas.height;
    const containerHeight = window.innerHeight * (isLandscape ? 0.65 : 0.8);
    const containerStyles = window.getComputedStyle(canvasContainer);
    const horizontalPadding = parseFloat(containerStyles.paddingLeft) + parseFloat(containerStyles.paddingRight);
    const verticalPadding = parseFloat(containerStyles.paddingTop) + parseFloat(containerStyles.paddingBottom);
    const maxDisplayWidth = containerWidth - horizontalPadding;
    const maxDisplayHeight = containerHeight - verticalPadding;
    const scale = Math.max(1, Math.floor(Math.min(
        maxDisplayWidth / canvas.width,
        maxDisplayHeight / canvas.height,
    )));

    canvasContainer.style.width = `${containerWidth}px`;
    canvasContainer.style.height = `${containerHeight}px`;
    canvas.style.width = `${canvas.width * scale}px`;
    canvas.style.height = `${canvas.height * scale}px`;
}

function setActiveTool(tool, activeButton) {
    activeTool = tool;

    toolButtons.forEach((button) => {
        const isActive = button === activeButton;

        button.classList.toggle("active", isActive);
    });
}

function setBrushSize(size, activeButton) {
    brushSize = size;

    brushSizeButtons.forEach((button) => {
        const isActive = button === activeButton;

        button.classList.toggle("active", isActive);
    });
}

function setPalette(palette) {
    colors = palette;
    colorPickerContainer.innerHTML = "";
    colorButtons.length = 0;

    Object.entries(colors).forEach(([hex, color]) => {
        const button = document.createElement("button");
        button.className = "color-button";
        button.style.backgroundColor = hex;

        button.addEventListener("click", () => {
            setColor(hex, button);
        });

        colorPickerContainer.appendChild(button);
        colorButtons.push(button);
    });

    const firstColor = Object.keys(colors)[0];

    if (!firstColor) {
        activeColor = null;
        return;
    }

    setColor(firstColor, colorButtons[0]);
}

function setColor(colorIndex, activeButton) {
    activeColor = colorIndex;

    colorButtons.forEach((button) => {
        button.classList.toggle("active", button === activeButton);
    });
}

function clearCanvas() {
    for (let i = 0; i < imageData.data.length; i += 4) {
        imageData.data[i] = 255;
        imageData.data[i + 1] = 255;
        imageData.data[i + 2] = 255;
        imageData.data[i + 3] = 255;
    }

    ctx.putImageData(imageData, 0, 0);
}

function getCanvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * (canvas.width / rect.width));
    const y = Math.floor((event.clientY - rect.top) * (canvas.height / rect.height));

    return { x, y };
}

function getPixelIndex(x, y) {
    return (y * canvas.width + x) * 4;
}

function getActivePaintColor() {
    if (activeTool === "erase") {
        return eraserColor;
    }

    return colors[activeColor];
}

function colorsMatch(index, color) {
    return imageData.data[index] === color[0]
        && imageData.data[index + 1] === color[1]
        && imageData.data[index + 2] === color[2]
        && imageData.data[index + 3] === color[3];
}

function setPixelAtIndex(index, color) {
    imageData.data[index] = color[0];
    imageData.data[index + 1] = color[1];
    imageData.data[index + 2] = color[2];
    imageData.data[index + 3] = color[3];
}

function paintPixel(x, y) {
    if (x < 0 || x >= canvas.width || y < 0 || y >= canvas.height) {
        return;
    }

    setPixelAtIndex(getPixelIndex(x, y), getActivePaintColor());
}

function stampBrush(centerX, centerY) {
    const radius = Math.floor(brushSize / 2);

    for (let y = centerY - radius; y <= centerY + radius; y++) {
        for (let x = centerX - radius; x <= centerX + radius; x++) {
            const dx = x - centerX;
            const dy = y - centerY;

            if (dx * dx + dy * dy <= radius * radius) {
                paintPixel(x, y);
            }
        }
    }
}

function paintBetween(start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);

    for (let i = 0; i <= steps; i++) {
        const x = Math.round(start.x + (dx * i) / steps);
        const y = Math.round(start.y + (dy * i) / steps);

        stampBrush(x, y);
    }
}

function fillArea(startX, startY) {
    const startIndex = getPixelIndex(startX, startY);
    const targetColor = [
        imageData.data[startIndex],
        imageData.data[startIndex + 1],
        imageData.data[startIndex + 2],
        imageData.data[startIndex + 3],
    ];
    const fillColor = colors[activeColor];

    if (!fillColor || colorsMatch(startIndex, fillColor)) {
        return;
    }

    const stack = [{ x: startX, y: startY }];

    while (stack.length > 0) {
        const { x, y } = stack.pop();

        if (x < 0 || x >= canvas.width || y < 0 || y >= canvas.height) {
            continue;
        }

        const index = getPixelIndex(x, y);

        if (!colorsMatch(index, targetColor)) {
            continue;
        }

        setPixelAtIndex(index, fillColor);

        stack.push({ x: x + 1, y });
        stack.push({ x: x - 1, y });
        stack.push({ x, y: y + 1 });
        stack.push({ x, y: y - 1 });
    }
}

function saveHistory() {
    history.push(new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height));

    if (history.length > 10) {
        history.shift();
    }
}

function undo() {
    if (history.length === 0) {
        return;
    }

    imageData = history.pop();
    ctx.putImageData(imageData, 0, 0);
}

canvas.addEventListener("pointerdown", (event) => {
    lastPoint = getCanvasPoint(event);

    canvas.setPointerCapture(event.pointerId);

    saveHistory();

    if (activeTool === "fill") {
        fillArea(lastPoint.x, lastPoint.y);
        lastPoint = null;
    } else {
        isDrawing = true;
        stampBrush(lastPoint.x, lastPoint.y);
    }

    ctx.putImageData(imageData, 0, 0);
});

canvas.addEventListener("pointermove", (event) => {
    if (!isDrawing) {
        return;
    }

    const nextPoint = getCanvasPoint(event);

    paintBetween(lastPoint, nextPoint);
    ctx.putImageData(imageData, 0, 0);
    lastPoint = nextPoint;
});

canvas.addEventListener("pointerup", () => {
    isDrawing = false;
    lastPoint = null;
});

canvas.addEventListener("pointercancel", () => {
    isDrawing = false;
    lastPoint = null;
});

toolButtons.forEach((button) => {
    button.addEventListener("click", () => {
        setActiveTool(button.dataset.tool, button);
    });
});

brushSizeButtons.forEach((button) => {
    button.addEventListener("click", () => {
        setBrushSize(Number(button.dataset.brushSize), button);
    });
});

undoButton.addEventListener("click", () => {
    undo();
});

window.addEventListener("resize", resizeCanvasDisplay);


let palette = {
    "#2c302e": [44, 48, 46, 255],
    "#474a48": [71, 74, 72, 255],
    "#909590": [144, 149, 144, 255],
    "#9AE19D": [154, 225, 157, 255],
    "#537A5A": [83, 122, 90, 255],
}

setPalette(palette);
setActiveTool("paint", toolButtons[0]);
setBrushSize(1, brushSizeButtons[0]);
clearCanvas();
resizeCanvasDisplay();
