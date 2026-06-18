import { notFound } from "next/navigation";
import { getWorkImagePublicUrl } from "../../../utils/supabase/storage";
import { createClient } from "../../../utils/supabase/server";

type WorkPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function WorkPage({ params }: WorkPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: work, error } = await supabase
    .from("works")
    .select(
      `
        id,
        title,
        image_path,
        created_at,
        profiles!works_user_id_fkey (
          username,
          display_name
        ),
        daily!works_prompt_id_fkey (
          prompt_text,
          prompt_date
        )
      `,
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !work) {
    console.error("Error fetching work:", error);
    notFound();
  }

  const imageUrl = getWorkImagePublicUrl(supabase, work.image_path);
  const profile = Array.isArray(work.profiles) ? work.profiles[0] : work.profiles;
  const daily = Array.isArray(work.daily) ? work.daily[0] : work.daily;
  const displayName = profile?.display_name || profile?.username || "Unknown Artist";

  return (
    <>
      <header>
        <h1>{work.title}</h1>
      </header>
      <main>
        <article className="work-detail">
          {imageUrl ? (
            <img className="work-image" src={imageUrl} alt={work.title} />
          ) : (
            <div className="work-image-missing">No image available</div>
          )}
          <div className="work-meta">
            <p>By {displayName}</p>
            {daily?.prompt_text ? <p>Prompt: {daily.prompt_text}</p> : null}
            {daily?.prompt_date ? <p>Date: {daily.prompt_date}</p> : null}
          </div>
        </article>
      </main>
    </>
  );
}
