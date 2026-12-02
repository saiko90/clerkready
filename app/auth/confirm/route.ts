import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "@/lib/supabase/server";

// Target of the sign-in email: exchanges the one-time token for a session cookie.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const token_hash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  if (token_hash && type === "magiclink") {
    const supabase = await serverClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash, type: "magiclink" });
    if (!error) return NextResponse.redirect(new URL("/dashboard", url.origin));
  }
  return NextResponse.redirect(new URL("/login?expired=1", url.origin));
}
