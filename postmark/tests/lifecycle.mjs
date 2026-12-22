import { Buffer } from "node:buffer";
// Deliberately refuse a hosted URL. Never use real customer accounts in these checks.
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  readEntries,
  storeEntry,
  mediaLinks,
  paths,
  removeFiles,
  deleteEntry,
  bucket,
} from "../src/lib/journal.ts";
import { readFileSync } from "node:fs";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
assert.equal(url, "http://127.0.0.1:55321");
const make = () =>
  createClient(url, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
const people = [];
async function account() {
  const client = make(),
    email = randomUUID() + "@example.com",
    password = randomUUID() + "A1!";
  const { data, error } = await client.auth.signUp({ email, password });
  assert.ifError(error);
  assert(data.session);
  const person = { client, email, password, id: data.user.id };
  people.push(person);
  assert.deepEqual(await readEntries(client, person.id), []);
  assert.ifError(
    (
      await client
        .from("profiles")
        .insert({ id: person.id, display_name: "QA" })
    ).error,
  );
  return person;
}
async function erase(p) {
  const { error } = await p.client.functions.invoke("delete-account", {
    body: { password: p.password },
  });
  if (error) throw Error("Delete failed " + error.context?.status);
  p.deleted = true;
  assert(
    (
      await make().auth.signInWithPassword({
        email: p.email,
        password: p.password,
      })
    ).error,
  );
}
try {
  const a = await account(),
    b = await account();
  console.log("PASS two independent signups with empty journals");
  const fields = {
    id: randomUUID(),
    user_id: a.id,
    city: "Harbor",
    country: "Test",
    headline: "Photo walk",
    story: "Recorded locally",
    lat: 15,
    lon: -12,
    photos: [randomUUID()],
    audio: randomUUID(),
    visited_at: "2026-12-01",
    revision: 1,
  };
  const [image, audio] = paths(fields);
  const store = a.client.storage.from(bucket),
    other = b.client.storage.from(bucket);
  const photo = readFileSync(new URL("./photo.jpg", import.meta.url));
  const sound = readFileSync(new URL("./note.m4a", import.meta.url));
  assert.ifError(
    (await store.upload(image, photo, { contentType: "image/jpeg" })).error,
  );
  assert.ifError(
    (await store.upload(audio, sound, { contentType: "audio/mp4" })).error,
  );
  const first = await storeEntry(a.client, fields);
  assert.deepEqual(await readEntries(b.client, a.id), []);
  assert(
    (await b.client.from("journals").insert({ ...fields, id: randomUUID() }))
      .error,
  );
  assert((await other.download(image)).error);
  assert((await other.createSignedUrl(audio, 60)).error);
  assert.deepEqual((await other.remove([image])).data, []);
  assert.deepEqual(
    (await b.client.from("journals").delete().eq("id", first.id).select()).data,
    [],
  );
  assert.deepEqual(
    (
      await b.client
        .from("profiles")
        .update({ display_name: "No" })
        .eq("id", a.id)
        .select()
    ).data,
    [],
  );
  assert((await make().from("journals").select()).error);
  console.log("PASS row ownership and private photo and audio access");
  const changed = await storeEntry(
    a.client,
    { ...fields, story: "Edited" },
    first,
  );
  await assert.rejects(storeEntry(a.client, fields, first));
  assert.ifError((await a.client.auth.signOut()).error);
  assert.ifError(
    (
      await a.client.auth.signInWithPassword({
        email: a.email,
        password: a.password,
      })
    ).error,
  );
  const rows = await readEntries(a.client, a.id);
  assert.equal(rows[0].story, "Edited");
  const urls = await mediaLinks(a.client, rows);
  for (const [name, bytes] of [
    [image, photo],
    [audio, sound],
  ]) {
    const response = await fetch(urls.get(name));
    assert.equal(response.status, 200);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
  }
  console.log(
    "PASS real upload, edit, conflict rejection, sign out, reopen and byte-for-byte download",
  );
  await deleteEntry(a.client, changed);
  await removeFiles(a.client, paths(changed));
  assert.deepEqual(await readEntries(a.client, a.id), []);
  assert((await store.download(image)).error);
  assert((await store.download(audio)).error);
  console.log("PASS journal and attachment deletion");
  assert.ifError(
    (await store.upload(image, photo, { contentType: "image/jpeg" })).error,
  );
  await storeEntry(a.client, { ...fields, audio: null });
  const denied = await a.client.functions.invoke("delete-account", {
    body: { password: randomUUID() },
  });
  assert.equal(denied.error?.context.status, 403);
  await erase(a);
  assert((await a.client.auth.getUser()).error);
  assert(
    (
      await store.upload(a.id + "/" + randomUUID() + ".jpg", photo, {
        contentType: "image/jpeg",
      })
    ).error,
  );
  console.log("PASS deleted user cannot upload with a cached session");
  assert((await store.download(image)).error);
  assert.equal((await b.client.auth.getUser()).data.user.id, b.id);
  await erase(b);
  console.log(
    "PASS reauthentication, account deletion and surviving account isolation",
  );
} finally {
  for (const p of people)
    if (!p.deleted)
      await erase(p).catch(() =>
        console.warn("Clean up disposable test database after failure"),
      );
}
