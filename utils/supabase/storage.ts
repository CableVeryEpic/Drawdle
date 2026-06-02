import type { SupabaseClient } from "@supabase/supabase-js";

const WORKS_BUCKET = "works";

export function getWorkImagePublicUrl(
  supabase: SupabaseClient,
  imagePath: string | null,
) {
  if (!imagePath) {
    return null;
  }

  const { data } = supabase.storage.from(WORKS_BUCKET).getPublicUrl(imagePath);

  return data.publicUrl;
}
