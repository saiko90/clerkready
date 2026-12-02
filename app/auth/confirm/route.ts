import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "@/lib/supabase/server";

// Target of every ClerkReady auth email: sign-in link, sign-up confirmation and password reset.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const token_hash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const to = (p: string) => NextResponse.redirect(new URL(p, url.origin));
  if (!token_hash) return to("/login?expired=1");
  const supabase = await serverClient();
  if (type === "magiclink") {
    const { error } = await supabase.auth.verifyOtp({ token_hash, type: "magiclink" });
    return to(error ? "/login?expired=1" : "/dashboard");
  }
  if (type === "signup") {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash, type: "email" });
    if (error || !data.user) return to("/login?expired=1");
    const org = String(data.user.user_metadata?.organization ?? "").trim();
    await supabase.from("cr_profiles").upsert({ user_id: data.user.id, organization: org || null }, { onConflict: "user_id", ignoreDuplicates: true });
    return to("/dashboard");
  }
  if (type === "recovery") {
    const { error } = await supabase.auth.verifyOtp({ token_hash, type: "recovery" });
    return to(error ? "/forgot" : "/account?reset=1");
  }
  return to("/login");
}
