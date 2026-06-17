import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "../../../../utils/supabase/admin";
import { getNextPromptDateOffset } from "../../../../utils/daily";
import { generateDaily } from "../../../../utils/generateDaily";

export async function GET(request: NextRequest) {
    const authHeader = request.headers.get("Authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
        return NextResponse.json({ error: "Server configuration error: Missing CRON_SECRET" }, { status: 500 });
    }

    if (authHeader !== `Bearer ${cronSecret}`) {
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

    const generatedDaily = generateDaily(targetDate);
    const { data: insertedDaily, error: insertError } = await supabase
        .from("daily")
        .insert({
            prompt_date: generatedDaily.promptDate,
            prompt_text: generatedDaily.promptText,
            palette: generatedDaily.palette,
            word_pool: generatedDaily.wordPool,
            width: generatedDaily.width,
            height: generatedDaily.height
        })
        .select("id, prompt_date")
        .single();

    if (insertError) {
        return NextResponse.json(
            { error: insertError.message },
            { status: 500 }
        );
    }

    return NextResponse.json({ 
        ok: true,
        status: "created",
        promptDate: insertedDaily.prompt_date,
        dailyId: insertedDaily.id
    });
}