// Render each top-level JSON file sequentially; no shell interpolation of filenames.
const { readdirSync, mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { renderLottie } = require('lottie-render');

async function main() {
  const input = path.join(__dirname, 'animations');
  const output = path.join(__dirname, 'videos');
  const files = readdirSync(input, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.json'))
    .map(entry => entry.name).sort();
  if (!files.length) throw new Error('Add at least one .json file to animations/');
  mkdirSync(output, { recursive: true });
  const manifest = [];
  for (const file of files) {
    const outputPath = path.join(output, file.slice(0, -5) + '.mp4');
    const result = await renderLottie(path.join(input, file), {
      outputPath, fps: 30, frameRateMode: 'resample', backgroundColor: '#ffffff',
      timeoutMs: 120_000,
    });
    if (!result.success) throw new Error(`${file}: ${result.error}`);
    const probe = JSON.parse(execFileSync('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0', '-show_entries',
      'stream=codec_name,width,height:format=duration', '-of', 'json', outputPath,
    ], { encoding: 'utf8' }));
    if (probe.streams[0]?.codec_name !== 'h264' || !(Number(probe.format.duration) > 0)) {
      throw new Error(`${file}: output is not a valid H.264 video`);
    }
    manifest.push({ input: file, output: path.basename(outputPath), ...probe.streams[0], duration: Number(probe.format.duration) });
    console.log(`Rendered ${file} → ${path.basename(outputPath)}`);
  }
  writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
