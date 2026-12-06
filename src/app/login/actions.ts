"use server";

import { createClient } from "@/lib/supabase/server";

export async function signInWithPasswordAction(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Unable to reach authentication service. Check your .env.local keys.",
    };
  }
}
