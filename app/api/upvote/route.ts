import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "../../../utils/supabase/server";

type UpvoteAction = "upvote" | "remove";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const { 
    data: { user }, 
    error: userError 
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { workId, action } = body as { workId: string; action: UpvoteAction };

  if (!workId) {
    return NextResponse.json({ error: "Work ID is required" }, { status: 400 });
  }

  if (action !== "upvote" && action !== "remove") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  if (action === "upvote") {
    const { error } = await supabase.from("upvotes").upsert({
      user_id: user.id,
      work_id: workId,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    const { error } = await supabase
    .from("upvotes")
    .delete()
    .eq("user_id", user.id)
    .eq("work_id", workId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  const { count, error: countError } = await supabase
    .from("upvotes")
    .select("*", { count: "exact", head: true })
    .eq("work_id", workId);

  if (countError) {
    return NextResponse.json({ error: countError.message }, { status: 500 });
  }

  return NextResponse.json({
    upvoted: action === "upvote",
    upvoteCount: count ?? 0,
  });
}
