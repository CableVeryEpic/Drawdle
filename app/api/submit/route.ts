import { NextResponse, type NextRequest } from "next/server";
import { areCanvasDimensions } from "../../../components/drawing/dimensions";
import {
  getEncodedPaletteHexes,
  isPalette,
} from "../../../components/drawing/palettes";
import type { PixelDataRle } from "../../../components/drawing/types";
import { getPromptDate } from "../../../utils/daily";
import { createClient } from "../../../utils/supabase/server";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_TITLE_LENGTH = 80;
const WORKS_BUCKET = "works";

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function isHexColor(value: unknown) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function encodedPalettesMatch(
  submittedPalette: string[],
  expectedPalette: string[],
) {
  return (
    submittedPalette.length === expectedPalette.length &&
    submittedPalette.every(
      (hex, index) => hex.toLowerCase() === expectedPalette[index],
    )
  );
}

function validatePixelData(
  value: unknown,
  expectedWidth: number,
  expectedHeight: number,
): value is PixelDataRle {
  if (!value || typeof value !== "object") {
    return false;
  }

  const pixelData = value as PixelDataRle;

  if (
    pixelData.version !== 1 ||
    pixelData.width !== expectedWidth ||
    pixelData.height !== expectedHeight ||
    !Array.isArray(pixelData.palette) ||
    !Array.isArray(pixelData.runs) ||
    pixelData.palette.length === 0 ||
    pixelData.palette.length > 64 ||
    pixelData.palette[0]?.toLowerCase() !== "#ffffff" ||
    !pixelData.palette.every(isHexColor)
  ) {
    return false;
  }

  let pixelCount = 0;

  for (const run of pixelData.runs) {
    if (
      !Array.isArray(run) ||
      run.length !== 2 ||
      !Number.isInteger(run[0]) ||
      !Number.isInteger(run[1]) ||
      run[0] < 0 ||
      run[0] >= pixelData.palette.length ||
      run[1] <= 0
    ) {
      return false;
    }

    pixelCount += run[1];
  }

  return pixelCount === pixelData.width * pixelData.height;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return jsonError("You must be logged in to submit a work.", 401);
  }

  const formData = await request.formData();
  const title = formData.get("title");
  const pixelDataJson = formData.get("pixelData");
  const image = formData.get("image");

  if (typeof title !== "string" || title.trim().length === 0) {
    return jsonError("Title is required.", 400);
  }

  if (title.trim().length > MAX_TITLE_LENGTH) {
    return jsonError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`, 400);
  }

  if (typeof pixelDataJson !== "string") {
    return jsonError("Pixel data is required.", 400);
  }

  if (!(image instanceof File)) {
    return jsonError("Image file is required.", 400);
  }

  if (image.type !== "image/png") {
    return jsonError("Image must be a PNG.", 400);
  }

  if (image.size > MAX_IMAGE_BYTES) {
    return jsonError("Image is too large.", 400);
  }

  let pixelData: unknown;

  try {
    pixelData = JSON.parse(pixelDataJson);
  } catch {
    return jsonError("Pixel data must be valid JSON.", 400);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return jsonError(profileError.message, 500);
  }

  if (!profile) {
    return jsonError("Profile could not be found.", 404);
  }

  const { data: daily, error: dailyError } = await supabase
    .from("daily")
    .select("id, palette, width, height")
    .eq("prompt_date", getPromptDate())
    .maybeSingle();

  if (dailyError) {
    return jsonError(dailyError.message, 500);
  }

  if (!daily) {
    return jsonError("No daily prompt is available for today.", 404);
  }

  if (!areCanvasDimensions(daily.width, daily.height)) {
    return jsonError("Today's canvas dimensions are invalid.", 500);
  }

  if (!validatePixelData(pixelData, daily.width, daily.height)) {
    return jsonError("Pixel data is invalid.", 400);
  }

  if (!isPalette(daily.palette)) {
    return jsonError("Today's palette is invalid.", 500);
  }

  if (!encodedPalettesMatch(pixelData.palette, getEncodedPaletteHexes(daily.palette))) {
    return jsonError("Pixel data does not match today's palette.", 400);
  }

  const { data: existingWork, error: existingWorkError } = await supabase
    .from("works")
    .select("id")
    .eq("user_id", user.id)
    .eq("prompt_id", daily.id)
    .maybeSingle();

  if (existingWorkError) {
    return jsonError(existingWorkError.message, 500);
  }

  if (existingWork) {
    return jsonError("You have already submitted today's work.", 409);
  }

  const workId = crypto.randomUUID();
  const imagePath = `${user.id}/${workId}.png`;
  const { error: uploadError } = await supabase.storage
    .from(WORKS_BUCKET)
    .upload(imagePath, image, {
      contentType: "image/png",
      upsert: false,
    });

  if (uploadError) {
    return jsonError(uploadError.message, 500);
  }

  const { error: insertError } = await supabase.from("works").insert({
    id: workId,
    image_path: imagePath,
    pixel_data: pixelData,
    prompt_id: daily.id,
    title: title.trim(),
    user_id: user.id,
  });

  if (insertError) {
    if (insertError.code === "23505") {
      return jsonError("You have already submitted today's work.", 409);
    }

    await supabase.storage.from(WORKS_BUCKET).remove([imagePath]);
    return jsonError(insertError.message, 500);
  }

  return NextResponse.json({ workId });
}
