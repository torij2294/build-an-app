---
name: verify-data
description: Validate real authentication, private storage, submissions, account isolation and deletion using disposable accounts in development.
---

# Prove the backend

Confirm the environment before writing. Use an isolated development project with deletion authorized for disposable accounts only. Stop if the target is unclear. Never print tokens or use customer content.

- Create A and B through real sign-up. Verify confirmation as configured, empty profiles, sign-out, wrong credentials and sign-in. Check account switching on the same device.
- As A submit a unique record and a real attachment. Test the actual input type, including mic recording or a second listener for live audio. Reopen on another device. Compare file bytes or playback and confirm private storage.
- Use B's own session to check access controls on the test records. Verify B cannot read, edit or delete A's data or get an attachment URL. Check anonymous access too.
- Interrupt a save. Retry. Verify one result and no lost input. Edit concurrently, confirm a conflict and inspect orphan handling.
- Delete the item. Confirm the row and file are gone. Recreate a record, cancel account deletion, reject a wrong password and complete deletion as A. Confirm the identity, profile, rows and files disappear and stale sessions cannot write. B must still work.
- Clean up B and all test artifacts. Report the exact environment, observed results, limitations and remaining cleanup. For this repo run `npm run test:local` from `postmark` only against the isolated local stack.
