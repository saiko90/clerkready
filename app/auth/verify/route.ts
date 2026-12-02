import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "@/lib/supabase/server";

// Spends the one-time token from an auth email (sign-in link, sign-up confirmation, password reset).
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const token_hash = String(form.get("token_hash") ?? "");
  const type = String(form.get("type") ?? "");
  const to = (p: string) => NextResponse.redirect(new URL(p, req.url), { status: 303 });
  if (!token_hash) return to("/login?expired=1");
  const supabase = await serverClient();
  if (type === "magiclink") {
    const { error } = await supabase.auth.verifyOtp({ token_hash, type: "magiclink" });
    return to(error ? "/login?expired=1" : "/dashboard");
  }
  if (type === "signup") {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash, type: "email" });
    if (error || !data.user) return to("/login?confirmed=maybe");
    const org = String(data.user.user_metadata?.organization ?? "").trim();
    await supabase.from("cr_profiles").upsert({ user_id: data.user.id, organization: org || null }, { onConflict: "user_id", ignoreDuplicates: true });
    return to("/dashboard");
  }
  if (type === "recovery") {
    const { error } = await supabase.auth.verifyOtp({ token_hash, type: "recovery" });
    return to(error ? "/forgot?expired=1" : "/account?reset=1");
  }
  return to("/login");
}
