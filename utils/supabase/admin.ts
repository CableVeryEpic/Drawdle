import "server-only";

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY as string;

export function createAdminClient() {
    if (!supabaseUrl || !supabaseSecretKey) {
        throw new Error("Missing Supabase configuration. Please check your environment variables.");
    }

    return createClient(supabaseUrl, supabaseSecretKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        }
    });
}