import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "../../../../utils/supabase/admin";
import { getNextPromptDateOffset } from "../../../../utils/daily";

function isAuthorized(request: NextRequest) {
    const secret = request.nextUrl.searchParams.get("secret");

    return secret === process.env.CRON_SECRET;
}

export async function GET(request: NextRequest) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createAdminClient();
    const targetDate = getNextPromptDateOffset(1);

    const { data: existingDaily, error: existingDailyError } = await supabase
        .from("daily")
        .select("id")
        .eq("prompt_date", targetDate)
        .maybeSingle();

    if (existingDailyError) {
        return NextResponse.json({ 
            error: existingDailyError.message }, 
            { status: 500 }
        );
    }

    if (existingDaily) {
        return NextResponse.json({ 
            ok: true,
            status: "already_exists",
            promptDate: targetDate,
            dailyId: existingDaily.id
        });
    }

    return NextResponse.json({ 
        ok: true,
        status: "missing_daily_row",
        promptDate: targetDate,
        message: "Daily row does not exist yet. TODO: Generation"
    });
}