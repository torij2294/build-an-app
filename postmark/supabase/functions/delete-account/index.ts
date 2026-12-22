// Never accept a target ID or storage prefix from the caller.
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
const json = (status: number, message: string) =>
  Response.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, "Use POST");
  const jwt = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!jwt) return json(401, "Sign in first");
  const opts = { auth: { autoRefreshToken: false, persistSession: false } };
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const auth = createClient(
      url,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      opts,
    ).auth;
    const {
      data: { user },
      error,
    } = await auth.getUser(jwt);
    if (error || !user?.email) return json(401, "Sign in again");
    const { password } = await req.json();
    if (!password || typeof password !== "string" || password.length > 1024)
      return json(400, "Password required");
    const check = await auth.signInWithPassword({
      email: user.email,
      password,
    });
    if (check.error || check.data.user?.id !== user.id)
      return json(403, "Check the password and try again");
    const admin = createClient(
      url,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      opts,
    );
    const media = admin.storage.from("journal-media");
    for (;;) {
      const { data, error } = await media.list(user.id, { limit: 100 });
      if (error) throw error;
      if (!data.length) break;
      const removed = await media.remove(
        data.map((file) => user.id + "/" + file.name),
      );
      if (removed.error || !removed.data?.length)
        throw new Error("cleanup failed");
    }
    // The database cascades both journals and the profile from auth.users.
    const result = await admin.auth.admin.deleteUser(user.id);
    if (result.error) throw result.error;
    return json(200, "Account deleted");
  } catch {
    return json(500, "Could not finish deleting the account. Please retry.");
  }
});
