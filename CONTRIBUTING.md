# Working on this together

There are two of us, each with our own Claude. The one rule that keeps us out of each other's way:

**Nobody changes `main` directly. Every change goes in through a pull request.**

`main` is the live app. Whatever lands there is on everyone's phone about 90 seconds later.

## The words

- **Branch**: your own copy of the app to change. Nothing you do there touches the live app.
- **Pull request** (PR): "here's what I changed, ready to add it?" It shows every line that changed and has room to talk.
- **Merge**: adding it to `main`, which makes it live.

## Each change, start to finish

1. **Start from the latest.** Others may have changed things since last time.
   ```bash
   git checkout main
   git pull
   git checkout -b add-nh-spots      # name it after what you're doing
   ```
2. **Make the change.** One thing per branch. New spots and a new feature are two branches.
3. **Check it.** Both must pass.
   ```bash
   npm test
   npm run build
   ```
4. **Send it up.**
   ```bash
   git add -A
   git commit -m "Add two New Hampshire spots"
   git push -u origin add-nh-spots
   ```
5. **Open the pull request** on GitHub, against `main`. Say what changed, how you checked it, and what you're unsure about. Add screenshots at phone width if a screen changed.
6. **Look at the checks.** GitHub runs the tests and the build on each pull request. A red cross means it isn't ready.
7. **Merge it when you're happy.** Either of you can. Asking the other to look first is a good habit, not a requirement. Use "Squash and merge", then delete the branch.
8. **Look at the live app** a couple of minutes later.

Telling your Claude "add these spots and open a pull request, don't push to main" covers steps 1 to 6.

## Who does what

- **Shanin and his dad both decide what goes live.** Either one can merge a pull request, their own or the other's, and either one can approve spots on the review page.
- For anything big, or anything that changes the other person's work, talk first.
- The GitHub, Vercel and database accounts are Shanin's, so a few steps that need those logins go through him.
- Spot facts go to whoever has stood there. If you've been and the app is wrong, you're right.

## Getting access

The repo is public, so anyone can read it with the link. To push branches you must be a collaborator: Shanin adds you on GitHub under Settings, Collaborators. Until then you can fork the repo and open a pull request from your fork.

## Previews

Vercel may build a preview copy of a pull request and post its link there. If it says it needs authorization, Shanin approves it in Vercel. Previews have **no database and no keys** on purpose, so they can't touch real data. They show only the three spots in `lib/spots.ts`, and saving doesn't work.

## If two changes collide

GitHub will say the branch has conflicts. Bring in the latest and sort it out on your branch:

```bash
git checkout add-nh-spots
git fetch origin
git merge origin/main
```

Keep both sides' intent. Never fix a conflict by throwing away the other person's work, and never force-push `main`. `lib/candidates.json` is the likeliest place, because everyone adds to the end of it: keep both sets of entries.

## If something breaks on the live app

Open the merged pull request on GitHub, press **Revert**, and merge the pull request that makes. Shanin can also roll back at once in Vercel under Deployments. Fix it properly afterwards.

## Never put in this repo

It's public, and git keeps everything forever, even after it's deleted.

- Passwords, keys, tokens or the review passcode
- Anyone's home address or location, including ours, friends' and private spots
- Photos without a free licence, or reviews copied from Google, AllTrails or anywhere else

If a secret does get in, tell Shanin right away so it can be replaced. Deleting it isn't enough.
