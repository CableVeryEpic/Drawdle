import { notFound } from "next/navigation";
import { getWorkImagePublicUrl } from "../../../utils/supabase/storage";
import { createClient } from "../../../utils/supabase/server";
import { UpvoteButton } from "../../../components/works/UpvoteButton";

type WorkPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function WorkPage({ params }: WorkPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user }
  } = await supabase.auth.getUser();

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

  let hasUpvoted = false;

  if (user) {
    const { data: userUpvote, error: upvotesError } = await supabase
      .from("upvotes")
      .select("work_id")
      .eq("user_id", user.id)
      .eq("work_id", work.id)
      .maybeSingle();

      if (upvotesError) {
        console.error("Error fetching user upvotes:", upvotesError);
      } else {
        hasUpvoted = Boolean(userUpvote);
      }
  }

  const { count: upvoteCount, error: upvoteCountError } = await supabase
  .from("upvotes")
  .select("*", { count: "exact", head: true })
  .eq("work_id", work.id);

  if (upvoteCountError) {
    console.error("Error fetching upvote count:", upvoteCountError);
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
            <UpvoteButton
              workId={work.id}
              initialUpvoteCount={upvoteCount ?? 0}
              initiallyUpvoted={hasUpvoted}
              isLoggedIn={Boolean(user)}
              />
          </div>
        </article>
      </main>
    </>
  );
}
