# Start Here — Local Setup (do this on YOUR computer)

## 1. Install requirements (if not already)
- Node.js LTS: https://nodejs.org
- Git: https://git-scm.com
- Claude Code: `npm install -g @anthropic-ai/claude-code`

## 2. Create the project folder & git repo
```bash
mkdir aigate-lms
cd aigate-lms
git init
```
Copy the two files from this chat (`CLAUDE.md` and this `README-START-HERE.md`) into this folder.

## 3. Create a private GitHub repo
- Go to github.com -> New repository -> name it `aigate-lms` -> Private -> create (no README).
- Then locally:
```bash
git add .
git commit -m "chore: initial project brief"
git branch -M main
git remote add origin https://github.com/<your-username>/aigate-lms.git
git push -u origin main
```

## 4. Add secrets file (never commit this)
```bash
touch .env.example
echo ".env" >> .gitignore
echo "node_modules/" >> .gitignore
echo "dist/" >> .gitignore
echo "build/" >> .gitignore
```

## 5. Launch Claude Code and begin
```bash
claude
```
Then type:
```
Read CLAUDE.md and start with Phase 1. Ask me only the "open questions" listed at the
bottom of CLAUDE.md before writing code, then proceed phase by phase, committing to git
after each completed phase.
```

## 6. Rotate your WordPress admin password now
You shared it in a chat earlier — change it in wp-admin -> Users -> Profile -> New Password,
before continuing, as a safety precaution.

## 7. Confirm your Hostinger plan
Check whether your Hostinger plan supports Node.js hosting (hPanel usually has a "Node.js" or
"Setup Node.js App" option) or if you have a VPS. This decides how Phase 8 (deployment) works.
Screenshot your hPanel dashboard and share it with Claude Code when it asks in Phase 1.
