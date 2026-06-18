import { createClient } from "../../utils/supabase/server";
import { getPromptDate } from "../../utils/daily";
import { getWorkImagePublicUrl } from "../../utils/supabase/storage";
import Link from "next/link";
import type { ReactNode } from "react";

type LeaderboardWork = {
  id: string;
  title: string;
  image_path: string | null;
  created_at: string;
  prompt_date: string;
  prompt_text: string;
  username: string | null;
  display_name: string | null;
  upvote_count: number;
};

export default async function LeaderboardPage() {

  const supabase = await createClient();
  const promptDate = getPromptDate();
  const { data: works, error } = await supabase
    .from("leaderboard_works")
    .select(`
      id,
      title,
      image_path,
      created_at,
      prompt_date,
      prompt_text,
      username,
      display_name,
      upvote_count,
      id
      `)
    .eq("prompt_date", promptDate)
    .order("upvote_count", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(10);
  
  
  const leaderboardWorks = works as LeaderboardWork[] | null;
  const leaderboardItems = leaderboardWorks?.map((work, index) => ({
    ...work,
    rank: index + 1,
    image_url: getWorkImagePublicUrl(supabase, work.image_path),
  }));

  let leaderboardContent: React.ReactNode;

  if (error) {
    console.error("Error fetching leaderboard works:", error);
    leaderboardContent = <p>Could not load leaderboard.</p>;
  } 
  else if (!leaderboardItems?.length) {
    leaderboardContent = <p>No works found for today's prompt.</p>;
  } 
  else {
    leaderboardContent = (
      <ol className="leaderboard-list">
          {leaderboardItems.map((work) => (
            <li key={work.id} className="leaderboard-item">
              <Link href={`/work/${work.id}`} className="leaderboard-link">
                <div className="leaderboard-rank">#{work.rank}</div>
                {work.image_url ? (
                  <img className="leaderboard-image" src={work.image_url} alt={work.title} />
                ) : (
                  <div className="leaderboard-image-missing">No image</div>
                )}
                <div className="leaderboard-meta">
                  <h2>{work.title}</h2>
                  <p>By {work.display_name || work.username || "Unknown Artist"}</p>
                  <p>{work.upvote_count} upvotes</p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
    );
  }
  
  return (
    <>
      <header>
        <h1>LEADERBOARD</h1>
      </header>
      <main>
        {leaderboardContent}
      </main>
    </>
  );
}