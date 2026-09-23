# Commit Lottie JSON, download MP4

Render animations with GitHub Actions, without running a server. The workflow installs **lottie-render 1.1.0 from npm**, Chromium and FFmpeg, renders each animation sequentially, then uploads MP4 files and a metadata manifest.

## Try it in your fork

1. Fork this repository and enable Actions if GitHub asks.
2. Open **Actions → Render Lottie to MP4 → Run workflow** on the default branch.
3. Open the completed run and download **lottie-mp4** from **Artifacts**, or use the download link in the run summary. GitHub sign-in is required.
4. Unzip it: `sample.mp4` is a 400 × 400, 3-second, 30 FPS H.264 video. `manifest.json` contains the dimensions, codec and duration verified with FFprobe.

To automate your own animations, add or replace top-level `.json` files in `examples/github-actions/animations/` and commit to `main`. Each file generates an MP4 with the same base name. Subdirectories are not processed. Remove `sample.json` if you do not need it.

[Open the workflow](../../.github/workflows/render-lottie.yml) · [View runs in the original repository](https://github.com/steven-panxd/lottie-render/actions/workflows/render-lottie.yml)

## Copy into an existing repository

Copy these two items, keeping their paths:

- `.github/workflows/render-lottie.yml`
- `examples/github-actions/` (package files, `render.cjs` and your `animations/`; exclude `node_modules/` and generated `videos/`)

If your default branch is not `main`, update `on.push.branches`. Commit the workflow to the default branch to make the manual Run workflow button available. No API key, deployment, GitHub App or paid rendering service is needed.

The lockfile fixes the npm dependency versions. To upgrade the renderer deliberately, run `npm install --save-exact lottie-render@VERSION --ignore-scripts` inside this example and commit both package files.

## Output and limits

- White background, no audio or transparency; only self-contained Lottie JSON. Embed images and supply compatible glyphs; remote asset URLs are blocked.
- 30 FPS with duration-preserving resampling; source dimensions are retained. Edit `render.cjs` to set a different FPS or dimensions.
- Each render has a 120-second deadline. The entire job has a 15-minute limit. A newer run on the same branch cancels the older one.
- Any failed render or invalid MP4 fails the job; the artifact is uploaded only after all inputs pass verification.
- Artifacts expire after **7 days**. Download them before expiry; MP4 files are not committed back to Git.
- Use animations you are allowed to share. Committing a JSON to a public repository publishes that source file; the workflow is not a private upload service.

Standard GitHub-hosted runners are free for public repositories. Private repositories have plan-specific allowances, and artifact storage limits apply. Check [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) for your account. The workflow does not call the shared public demo.

## Run locally

With Node.js 20+ and FFmpeg installed:

```bash
cd examples/github-actions
npm ci --ignore-scripts --omit=optional
npx --no-install playwright install --with-deps chromium
npx --no-install lottie-render doctor
npm run render
```

On macOS, install FFmpeg with `brew install ffmpeg`. Linux browser dependencies may require sudo. Files are written to this example's `videos/` folder.
