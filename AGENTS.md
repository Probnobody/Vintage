# Vintage (Holliewood and Vine)

Read `CLAUDE.md` in this folder for the project. For item photos, measurements, and posting, follow [Listing photo and posting rules](docs/listing-photo-rules.md).

## Push when a task lands

Ricky authorizes ChatGPT and Codex to push finished public project changes to `Probnobody/Vintage` on `master` as part of each task, without waiting for a reminder. Honor explicit local-only, draft-only, or hold requests. Keep original photos, private SKU notes, seller records, unpublished drafts, and credentials local. Tasks with no public changes need no commit.

Unpushed work is not done. When a task finishes, before a long wait, and before the session ends:

1. `git pull --rebase`
2. Grep the diff for secrets. `.env.local` is gitignored; never add it.
3. Commit only the files this task touched, with a message that says what changed.
4. Confirm the destination is `Probnobody/Vintage`, then `git push origin master`. The GitHub connector can also commit the reviewed files directly to the fork.
5. Verify that the remote branch contains the commit and include the commit link in the task summary.

If the push fails (sandbox blocks network, auth, conflict), say so in your final message with the exact error. Do not leave work uncommitted and stay quiet about it.

Pushing does not deploy. The live site is ChatGPT Sites and goes live only when it is published.
