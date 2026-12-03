// Public values only: the Supabase publishable key is designed to be shipped to browsers.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://srcvnqfgtazupuzwznrr.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_YUwom0kvnMbpn8Rpug1FaA_1H35zkY_";
export const CONVERT_URL = `${SUPABASE_URL}/functions/v1/clerkready-convert`;
export const AUTH_URL = `${SUPABASE_URL}/functions/v1/clerkready-auth`;
export const SCAN_URL = `${SUPABASE_URL}/functions/v1/clerkready-scan`;
