const canvas = document.getElementById("drawCanvas");
const ctx = canvas.getContext("2d");
const toolButtons = document.querySelectorAll(".tool-button");
const brushSizeButtons = document.querySelectorAll(".brush-size-button");
const colorButtons = document.querySelectorAll(".color-button");

ctx.imageSmoothingEnabled = false;

const colors = [
    [255, 255, 255, 255],
    [20, 20, 20, 255],
    [255, 0, 0, 255],
    [0, 255, 0, 255],
    [0, 0, 255, 255],
    [255, 255, 0, 255],
];

const brush = {
    size: 1,
};

let imageData = ctx.createImageData(canvas.width, canvas.height);
let isDrawing = false;
let lastPoint = null;
let activeTool = "paint";
let activeColor = 1;

function setActiveTool(tool, activeButton) {
    activeTool = tool;

    toolButtons.forEach((button) => {
        const isActive = button === activeButton;

        button.classList.toggle("active", isActive);
    });
}

function setBrushSize(size, activeButton) {
    brush.size = size;

    brushSizeButtons.forEach((button) => {
        const isActive = button === activeButton;

        button.classList.toggle("active", isActive);
    });
}

function setColor(colorIndex, activeButton) {
    activeColor = colorIndex;

    colorButtons.forEach((button) => {
        const isActive = button === activeButton;

        button.classList.toggle("active", isActive);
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

function paintPixel(x, y) {
    if (x < 0 || x >= canvas.width || y < 0 || y >= canvas.height) {
        return;
    }

    const index = (y * canvas.width + x) * 4;

    let color;

    if (activeTool === "erase") {
        color = colors[0];
    } else {
         color = colors[activeColor];
    }

    imageData.data[index] = color[0];
    imageData.data[index + 1] = color[1];
    imageData.data[index + 2] = color[2];
    imageData.data[index + 3] = color[3];
}

function stampBrush(centerX, centerY) {
    const radius = Math.floor(brush.size / 2);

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

canvas.addEventListener("pointerdown", (event) => {
    isDrawing = true;
    lastPoint = getCanvasPoint(event);

    canvas.setPointerCapture(event.pointerId);
    stampBrush(lastPoint.x, lastPoint.y);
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

colorButtons.forEach((button) => {
    button.addEventListener("click", () => {
        setColor(Number(button.dataset.color), button);
    });
});

clearCanvas();
