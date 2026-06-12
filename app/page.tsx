import { redirect } from "next/navigation";
import { DrawingCanvas } from "../components/drawing/DrawingCanvas";
import { areCanvasDimensions } from "../components/drawing/dimensions";
import { isPalette } from "../components/drawing/palettes";
import { getPromptDate } from "../utils/daily";
import { createClient } from "../utils/supabase/server";
import { isWordPool } from "../utils/wordPool";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const promptDate = getPromptDate();
  const { data: daily, error } = await supabase
    .from("daily")
    .select("id, prompt_text, palette, word_pool, width, height")
    .eq("prompt_date", promptDate)
    .maybeSingle();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (daily && !error) {
    if (user) {
      const { data: existingWork } = await supabase
        .from("works")
        .select("id")
        .eq("user_id", user.id)
        .eq("prompt_id", daily.id)
        .maybeSingle();

      if (existingWork) {
        redirect(`/work/${existingWork.id}`);
      }
    }
  }

  return (
    <>
      <header>
        <h1>DRAWDLE</h1>
      </header>
      <main>
        {daily &&
        !error &&
        isPalette(daily.palette) &&
        areCanvasDimensions(daily.width, daily.height) &&
        isWordPool(daily.word_pool) ? (
          <>
            <section className="daily-prompt">
              <p>{daily.prompt_text}</p>
            </section>
            <DrawingCanvas
              height={daily.height}
              palette={daily.palette}
              userEmail={user?.email}
              width={daily.width}
              wordPool={daily.word_pool}
            />
          </>
        ) : (
          <section className="daily-empty">
            <h2>No prompt available</h2>
            <p>There is no Drawdle prompt for {promptDate} yet.</p>
          </section>
        )}
      </main>
    </>
  );
}
