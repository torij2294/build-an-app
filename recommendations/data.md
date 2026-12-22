# Follow one piece of data all the way through

If I record a memory in Kyoto, can I listen to it next week on a different phone? Have the agent point to the database row, private file and code that removes both.

## Start with accounts

- Use managed auth such as [Supabase Auth](https://supabase.com/docs/guides/auth/quickstarts/react-native). Plan sign-up, email verification, expired links, recovery, sign-out and account deletion. Configure email delivery, allowed redirect URLs and deep links for each environment. Test on a device with the app closed.
- Give each user a profile tied to their actual auth ID. A new account starts empty. Test pending email confirmation separately from a signed-in session. Keep native session material in protected storage.
- Use versioned migrations. Enforce [row level security](https://supabase.com/docs/guides/database/postgres/row-level-security) on every exposed table and [Storage policies](https://supabase.com/docs/guides/storage/security/access-control) on private buckets. Check both the old row and proposed owner on updates. Hiding another user's button doesn't protect their data.
- Use a publishable key in the app. Assume every `EXPO_PUBLIC_` value can be read by anyone with the bundle. Keep database passwords, secret keys, admin access, signing keys and AI credentials server-side. See [Supabase API keys](https://supabase.com/docs/guides/api/api-keys).

## Follow a voice note

1. Explain when the mic is needed. Ask on Record. Handle denial, interruption, a short clip, a long clip and removal before saving.
2. Stop the recorder, confirm bytes exist and play the local clip. Upload to an owner-scoped private path with a size and type limit. A local file URI only works on that device.
3. Store the durable file reference with the record. Use short-lived signed links for playback. Keep URLs out of logs. Differentiate an upload failure from a database timeout where the write may have succeeded.
4. Read the saved record again. Sign in on another phone. Play it. Edit the entry while the first copy is still open. Detect a stale edit instead of overwriting the newer one.
5. Remove the clip. Confirm its object is gone. Check incomplete uploads and orphan cleanup. Include interrupted and repeated requests in the test.

## When the app uses AI

Ask the owner to create a restricted key in their provider dashboard and enter it directly in the [function secret manager](https://supabase.com/docs/guides/functions/secrets). Never ask them to paste its value into chat. Keep separate development and production values. Confirm the deployment can use the key with a tiny authorized request. Verify error, cost limit, timeout and retry behavior.

Call an authenticated backend. Check access to each source file, validate size and type, cap usage, limit logging and return only the requested result. Explain what leaves the device, let the person review a transcript and preserve the original until they choose otherwise. Include derived text and provider retention in the deletion plan. Postmark stores and plays the original voice note. It does not require an AI account.

## Delete means follow every copy

Ask for confirmation and recent authentication. Derive the user ID on the server. Delete stored files, linked rows and the auth identity. Clear local state and check that a second device loses access. Verify a different account still works. For production, inventory exports, cached files, signed URL lifetime, backups, retention periods, subscriptions and external processors. Tell people what happens to each. Plan a safe retry for partial failure.

[See the migration](../postmark/supabase/migrations/) · [Read the deletion function](../postmark/supabase/functions/delete-account/index.ts) · [Run the local tests](../postmark/tests/lifecycle.mjs) · [Next, choose a preview](preview.md)
