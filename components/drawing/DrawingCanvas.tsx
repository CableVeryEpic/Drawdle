"use client";

import { PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthForm } from "../auth/AuthForm";
import {
  cloneImageData,
  createBlankImageData,
  fillArea,
  paintBetween,
  stampBrush,
} from "./drawingEngine";
import { DEFAULT_PALETTE } from "./palettes";
import { createScaledPngBlob, encodeImageDataToRle } from "./pixelData";
import type { BrushSize, Palette, Point, Rgba, Tool } from "./types";
import { useLatestRef } from "./useLatestRef";

type DrawingCanvasProps = {
  height: number;
  palette?: Palette;
  userEmail?: string;
  width: number;
  wordPool: string[];
};

type DrawingSettings = {
  tool: Tool;
  colorHex: string;
  brushSize: BrushSize;
};

type ActivePanel = "canvas" | "title" | "auth";

const EXPORT_SCALE = 16;
const HISTORY_LIMIT = 10;
const MAX_TITLE_WORDS = 10;
const ERASER_COLOR: Rgba = [255, 255, 255, 255];
const tools: Tool[] = ["paint", "fill", "erase"];
const brushSizes: BrushSize[] = [1, 3, 5];

export function DrawingCanvas({
  palette = DEFAULT_PALETTE,
  userEmail,
  width,
  height,
  wordPool,
}: DrawingCanvasProps) {
  const router = useRouter();
  const paletteEntries = useMemo(() => Object.entries(palette), [palette]);
  const firstPaletteColor = paletteEntries[0]?.[0] ?? "";

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const imageDataRef = useRef<ImageData | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<Point | null>(null);

  const [settings, setSettings] = useState<DrawingSettings>({
    tool: "paint",
    colorHex: firstPaletteColor,
    brushSize: 1,
  });
  const [activePanel, setActivePanel] = useState<ActivePanel>("canvas");
  const [titleWords, setTitleWords] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState("");
  const [isSubmittingWork, setIsSubmittingWork] = useState(false);
  const [authenticatedEmail, setAuthenticatedEmail] = useState(userEmail ?? "");

  const paletteRef = useLatestRef(palette);
  const settingsRef = useLatestRef(settings);
  const selectedTitleWords = useMemo(() => new Set(titleWords), [titleWords]);
  const workTitle = titleWords.join(" ");
  const canSubmit = workTitle.trim().length > 0 && !isSubmittingWork;
  const isAuthenticated = authenticatedEmail.length > 0;

  useEffect(() => {
    if (settings.colorHex && palette[settings.colorHex]) {
      return;
    }

    setSettings((currentSettings) => ({
      ...currentSettings,
      colorHex: firstPaletteColor,
    }));
  }, [firstPaletteColor, palette, settings.colorHex]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      return;
    }

    ctx.imageSmoothingEnabled = false;
    ctxRef.current = ctx;
    imageDataRef.current = createBlankImageData(ctx, canvas.width, canvas.height);
    putImageData();
    resizeCanvasDisplay();

    window.addEventListener("resize", resizeCanvasDisplay);

    return () => {
      window.removeEventListener("resize", resizeCanvasDisplay);
    };
  }, [height, width]);

  function resizeCanvasDisplay() {
    const canvas = canvasRef.current;
    const canvasContainer = canvasContainerRef.current;

    if (!canvas || !canvasContainer) {
      return;
    }

    const containerWidth = window.innerWidth * 0.45;
    const isLandscape = canvas.width > canvas.height;
    const containerHeight = window.innerHeight * (isLandscape ? 0.65 : 0.8);
    const containerStyles = window.getComputedStyle(canvasContainer);
    const horizontalPadding =
      parseFloat(containerStyles.paddingLeft) +
      parseFloat(containerStyles.paddingRight);
    const verticalPadding =
      parseFloat(containerStyles.paddingTop) +
      parseFloat(containerStyles.paddingBottom);
    const maxDisplayWidth = containerWidth - horizontalPadding;
    const maxDisplayHeight = containerHeight - verticalPadding;
    const scale = Math.max(
      1,
      Math.floor(
        Math.min(maxDisplayWidth / canvas.width, maxDisplayHeight / canvas.height),
      ),
    );

    canvasContainer.style.width = `${containerWidth}px`;
    canvasContainer.style.height = `${containerHeight}px`;
    canvas.style.width = `${canvas.width * scale}px`;
    canvas.style.height = `${canvas.height * scale}px`;
  }

  function selectTool(tool: Tool) {
    setSettings((currentSettings) => ({ ...currentSettings, tool }));
  }

  function selectBrushSize(brushSize: BrushSize) {
    setSettings((currentSettings) => ({ ...currentSettings, brushSize }));
  }

  function selectColor(colorHex: string) {
    setSettings((currentSettings) => ({ ...currentSettings, colorHex }));
  }

  function getCanvasPoint(event: PointerEvent<HTMLCanvasElement>): Point {
    const canvas = canvasRef.current;

    if (!canvas) {
      return { x: 0, y: 0 };
    }

    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * (canvas.width / rect.width));
    const y = Math.floor((event.clientY - rect.top) * (canvas.height / rect.height));

    return { x, y };
  }

  function getActivePaintColor() {
    const { colorHex, tool } = settingsRef.current;

    if (tool === "erase") {
      return ERASER_COLOR;
    }

    return paletteRef.current[colorHex];
  }

  function putImageData() {
    const ctx = ctxRef.current;
    const imageData = imageDataRef.current;

    if (!ctx || !imageData) {
      return;
    }

    ctx.putImageData(imageData, 0, 0);
  }

  function saveHistory() {
    const imageData = imageDataRef.current;

    if (!imageData) {
      return;
    }

    historyRef.current.push(cloneImageData(imageData));

    if (historyRef.current.length > HISTORY_LIMIT) {
      historyRef.current.shift();
    }
  }

  function undo() {
    const previousImageData = historyRef.current.pop();

    if (!previousImageData) {
      return;
    }

    imageDataRef.current = previousImageData;
    putImageData();
  }

  function toggleTitlePanel() {
    setActivePanel((currentPanel) =>
      currentPanel === "canvas" ? "title" : "canvas",
    );
    handlePointerEnd();
  }

  function addTitleWord(word: string) {
    setTitleWords((currentWords) => {
      if (
        currentWords.length >= MAX_TITLE_WORDS ||
        currentWords.includes(word)
      ) {
        return currentWords;
      }

      return [...currentWords, word];
    });
  }

  function removeTitleWord(word: string) {
    setTitleWords((currentWords) =>
      currentWords.filter((titleWord) => titleWord !== word),
    );
  }

  async function handleSubmitWork() {
    if (!canSubmit) {
      return;
    }

    if (!isAuthenticated) {
      setSubmitError("");
      setActivePanel("auth");
      handlePointerEnd();
      return;
    }

    const canvas = canvasRef.current;
    const imageData = imageDataRef.current;

    if (!canvas || !imageData) {
      return;
    }

    setSubmitError("");
    setIsSubmittingWork(true);

    try {
      const pixelData = encodeImageDataToRle(imageData, paletteRef.current);
      const image = await createScaledPngBlob(canvas, EXPORT_SCALE);
      const formData = new FormData();

      formData.append("title", workTitle.trim());
      formData.append("pixelData", JSON.stringify(pixelData));
      formData.append("image", image, "work.png");

      const response = await fetch("/api/submit", {
        method: "POST",
        body: formData,
      });
      const responseBody = (await response.json()) as {
        error?: string;
        workId?: string;
      };

      if (!response.ok || !responseBody.workId) {
        setSubmitError(responseBody.error ?? "Could not submit work.");
        return;
      }

      router.push(`/work/${responseBody.workId}`);
      router.refresh();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not submit work.");
    } finally {
      setIsSubmittingWork(false);
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const imageData = imageDataRef.current;
    const activePaintColor = getActivePaintColor();
    const point = getCanvasPoint(event);

    if (!canvas || !imageData || !activePaintColor) {
      return;
    }

    lastPointRef.current = point;
    canvas.setPointerCapture(event.pointerId);
    saveHistory();

    if (settingsRef.current.tool === "fill") {
      fillArea(imageData, point.x, point.y, activePaintColor);
      lastPointRef.current = null;
    } else {
      isDrawingRef.current = true;
      stampBrush(
        imageData,
        point.x,
        point.y,
        settingsRef.current.brushSize,
        activePaintColor,
      );
    }

    putImageData();
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const imageData = imageDataRef.current;
    const lastPoint = lastPointRef.current;
    const activePaintColor = getActivePaintColor();

    if (!isDrawingRef.current || !imageData || !lastPoint || !activePaintColor) {
      return;
    }

    const nextPoint = getCanvasPoint(event);

    paintBetween(
      imageData,
      lastPoint,
      nextPoint,
      settingsRef.current.brushSize,
      activePaintColor,
    );
    putImageData();
    lastPointRef.current = nextPoint;
  }

  function handlePointerEnd() {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  }

  return (
    <div className="drawing-area">
      <div className="brush-controls">
        <div className="submission-controls">
          <button
            className={`title-button${activePanel !== "canvas" ? " active" : ""}`}
            onClick={toggleTitlePanel}
            type="button"
          >
            {activePanel === "canvas" ? "Title" : "Canvas"}
          </button>
          <button
            className="submit-button"
            disabled={!canSubmit}
            onClick={handleSubmitWork}
            type="button"
          >
            {isSubmittingWork ? "Submitting" : "Submit"}
          </button>
        </div>
        <div className="tool-toggle">
          {tools.map((tool) => (
            <button
              className={`tool-button${settings.tool === tool ? " active" : ""}`}
              key={tool}
              onClick={() => selectTool(tool)}
              type="button"
            >
              {tool[0].toUpperCase()}
              {tool.slice(1)}
            </button>
          ))}
        </div>
        <div className="brush-size-controls">
          {brushSizes.map((brushSize) => (
            <button
              className={`brush-size-button${
                settings.brushSize === brushSize ? " active" : ""
              }`}
              key={brushSize}
              onClick={() => selectBrushSize(brushSize)}
              type="button"
            >
              {brushSize}px
            </button>
          ))}
        </div>
        <div className="color-picker">
          {paletteEntries.map(([hex]) => (
            <button
              aria-label={`Select ${hex}`}
              className={`color-button${settings.colorHex === hex ? " active" : ""}`}
              key={hex}
              onClick={() => selectColor(hex)}
              style={{ backgroundColor: hex }}
              type="button"
            />
          ))}
        </div>
        <button className="undo-button" onClick={undo} type="button">
          Undo
        </button>
      </div>
      <div className="canvas-container" ref={canvasContainerRef}>
        {activePanel === "title" ? (
          <div className="title-panel">
            <h2>Title your work</h2>
            <div className="title-input-result">
              {titleWords.length > 0 ? (
                titleWords.map((word) => (
                  <button
                    className="selected-word-button"
                    key={word}
                    onClick={() => removeTitleWord(word)}
                    type="button"
                  >
                    {word}
                  </button>
                ))
              ) : (
                <p>No title selected</p>
              )}
            </div>
            <p className="title-word-count">
              {titleWords.length}/{MAX_TITLE_WORDS}
            </p>
            {submitError ? (
                <span className="title-message error">{submitError}</span>
              ) : null}
            <div className="word-pool">
              {wordPool.map((word) => (
                <button
                  className="word-button"
                  disabled={
                    selectedTitleWords.has(word) ||
                    titleWords.length >= MAX_TITLE_WORDS
                  }
                  key={word}
                  onClick={() => addTitleWord(word)}
                  type="button"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {activePanel === "auth" ? (
          <div className="embedded-auth-panel">
            <AuthForm
              onAuthSuccess={(email) => {
                setAuthenticatedEmail(email);
                setActivePanel("title");
              }}
            />
          </div>
        ) : null}
        <canvas
          className={activePanel !== "canvas" ? "hidden-canvas" : undefined}
          height={height}
          id="drawCanvas"
          onPointerCancel={handlePointerEnd}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          ref={canvasRef}
          width={width}
        />
      </div>
    </div>
  );
}
