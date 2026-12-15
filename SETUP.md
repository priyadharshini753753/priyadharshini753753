# GitHub profile cards — setup

## 1. Requirements

- Node.js 22 or newer
- npm (included with Node.js)
- This folder must be the root of the GitHub profile repository named `priyadharshini753753`.

## 2. Install and preview

Open a terminal in this folder and run:

```bash
npm ci
npm run render
```

Then open `profile/preview.html` in a browser (or use VS Code Live Server). It shows both light and dark versions. When GitHub data has not been fetched yet, the cards are explicitly marked `SAMPLE DATA`.

## 3. Add your optional avatar and font

Place your own image at `profile/assets/avatar.png`. The header will turn it into a 40×40 red pixel mosaic. Without the image, it uses a pixel monogram instead.

Place `JetBrainsMono-Regular.ttf` at `profile/assets/JetBrainsMono-Regular.ttf` to have the renderer subset and embed JetBrains Mono separately in each SVG. Without it, the SVGs use a system monospace fallback.

The paths and all profile details are controlled from `profile/config.json`.

## 4. Fetch live GitHub data locally (optional)

Create a GitHub personal access token with permission to read your public profile/repositories. In PowerShell, set it for the current terminal session:

```powershell
$env:GITHUB_TOKEN = "YOUR_TOKEN"
npm run fetch
npm run render
```

Do not paste your token into `config.json`, source files, or GitHub. The generated data file is `profile/data/github.json` and is excluded by `.gitignore`.

## 5. Enable automatic updates on GitHub

1. Push this project to the profile repository `priyadharshini753753`.
2. Open the repository's **Settings → Actions → General → Workflow permissions**.
3. Select **Read and write permissions** and save.
4. Open **Actions → Generate profile cards → Run workflow** once.

The workflow uses GitHub's built-in `GITHUB_TOKEN`; you do not need to create a separate repository secret. It also runs daily and when files under `profile/` change (generated cards and cached data are excluded from triggering it).

## 6. Update your profile later

Edit only `profile/config.json` for your name, role, location, about text, stack, projects and links. Run `npm run render` to regenerate the cards locally, or push the config change and let GitHub Actions do it.

## Notes

- The renderer creates 18 SVGs: nine cards in light mode and nine in dark mode.
- SVG files contain CSS animation only; there is no JavaScript inside the SVGs.
- Project-card links open a GitHub search scoped to your account unless a direct repository URL is added to that project's `repo` field in `profile/config.json`.
- This project has not been pushed to GitHub by this setup process.
