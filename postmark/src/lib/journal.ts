import type { SupabaseClient } from "@supabase/supabase-js";
export type Journal = {
  id: string;
  user_id: string;
  issue_number: number;
  city: string;
  country: string;
  headline: string;
  story: string;
  lat: number;
  lon: number;
  photos: string[];
  audio: string | null;
  visited_at: string;
  created_at: string;
  revision: number;
};
export type Entry = Omit<Journal, "issue_number" | "created_at">;
export const bucket = "journal-media";
export function paths(row: Entry) {
  const files = row.photos.map((id) => row.user_id + "/" + id + ".jpg");
  if (row.audio) files.push(row.user_id + "/" + row.audio + ".m4a");
  return files;
}
export async function readEntries(client: SupabaseClient, uid: string) {
  const rows: Journal[] = [];
  for (let start = 0; ; start += 100) {
    const { data, error } = await client
      .from("journals")
      .select("*")
      .eq("user_id", uid)
      .order("issue_number", { ascending: false })
      .range(start, start + 99);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 100) return rows;
  }
}
export async function mediaLinks(client: SupabaseClient, rows: Journal[]) {
  const names = rows.flatMap(paths);
  const links = new Map<string, string>();
  for (let i = 0; i < names.length; i += 80) {
    const { data, error } = await client.storage
      .from(bucket)
      .createSignedUrls(names.slice(i, i + 80), 3600);
    if (error) throw error;
    for (const link of data) {
      if (!link.signedUrl || !link.path)
        throw new Error("Could not open a private attachment. Please retry.");
      links.set(link.path, link.signedUrl);
    }
  }
  return links;
}
export async function storeEntry(
  client: SupabaseClient,
  row: Entry,
  old?: Journal,
) {
  const {
    id,
    user_id,
    photos,
    audio,
    lat,
    lon,
    headline,
    story,
    city,
    country,
    visited_at,
    revision,
  } = row;
  const input = {
    id,
    user_id,
    photos,
    audio,
    lat,
    lon,
    headline,
    story,
    city,
    country,
    visited_at,
    revision,
  };
  const { data, error } = await (
    old
      ? client
          .from("journals")
          .update({ ...input, revision: old.revision + 1 })
          .eq("id", old.id)
          .eq("revision", old.revision)
      : client.from("journals").insert(input)
  )
    .select()
    .single();
  if (error)
    throw error.code === "PGRST116"
      ? new Error("This entry changed. Refresh your journal and retry.")
      : error;
  return data as Journal;
}
export async function removeFiles(client: SupabaseClient, files: string[]) {
  if (!files.length) return;
  const { error } = await client.storage.from(bucket).remove(files);
  if (error) throw error;
}
export async function deleteEntry(client: SupabaseClient, row: Journal) {
  const { error } = await client
    .from("journals")
    .delete()
    .eq("id", row.id)
    .eq("revision", row.revision)
    .select("id")
    .single();
  if (error) throw error;
}
