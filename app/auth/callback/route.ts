import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "../../../utils/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const username = user?.user_metadata.username;

      if (user && typeof username === "string") {
        await supabase.from("profiles").upsert(
          {
            display_name:
              typeof user.user_metadata.display_name === "string"
                ? user.user_metadata.display_name
                : username,
            id: user.id,
            username,
          },
          { onConflict: "id" },
        );
      }
    }
  }

  return NextResponse.redirect(new URL(next, request.url));
}
