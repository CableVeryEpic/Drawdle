import { DrawingCanvas } from "../components/drawing/DrawingCanvas";
import { isPalette } from "../components/drawing/palettes";
import { getPromptDate } from "../utils/daily";
import { createClient } from "../utils/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const promptDate = getPromptDate();
  const { data: daily, error } = await supabase
    .from("daily")
    .select("prompt_text, palette")
    .eq("prompt_date", promptDate)
    .maybeSingle();

  console.log("Daily data:", daily, "Error:", error);
  return (
    <>
      <header>
        <h1>DRAWDLE</h1>
      </header>
      <main>
        {daily && !error && isPalette(daily.palette) ? (
          <>
            <section className="daily-prompt">
              <p>{daily.prompt_text}</p>
            </section>
            <DrawingCanvas palette={daily.palette} />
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
