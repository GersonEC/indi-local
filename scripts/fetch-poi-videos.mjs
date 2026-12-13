// Downloads the Pexels clip for every point in POI_VIDEOS and stores a light copy:
// 6 seconds, no audio, 480 px on the short side, plus a poster frame.
//   node scripts/fetch-poi-videos.mjs            only missing files
//   node scripts/fetch-poi-videos.mjs --force    everything again
// With PEXELS_API_KEY set it asks the API for the SD file; without, it follows
// the public download link on pexels.com and cuts the segment from there.
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = new URL("..", import.meta.url).pathname;
const source = fs.readFileSync(path.join(root, "components/destinations/locals.ts"), "utf8");
const entries = [...source.matchAll(/"([a-z]{2}-[a-z]+)":\s*\{\s*pexelsId:\s*(\d+)/g)].map((m) => ({ id: m[1], pexelsId: m[2] }));
const videos = path.join(root, "public/destinations/videos");
const posters = path.join(root, "public/destinations/posters");
fs.mkdirSync(videos, { recursive: true });
fs.mkdirSync(posters, { recursive: true });
const force = process.argv.includes("--force");
const UA = { "User-Agent": "Mozilla/5.0 (Macintosh) indi-local video fetch" };

async function fileUrl(pexelsId) {
  const key = process.env.PEXELS_API_KEY;
  if (key) {
    const res = await fetch(`https://api.pexels.com/videos/videos/${pexelsId}`, { headers: { Authorization: key } });
    if (res.ok) {
      const data = await res.json();
      const files = (data.video_files ?? []).filter((f) => f.file_type === "video/mp4" && f.width && f.height);
      const short = (f) => Math.min(f.width, f.height);
      const pick = files.filter((f) => short(f) >= 480).sort((a, b) => short(a) - short(b))[0] ?? files[0];
      if (pick) return pick.link;
    }
  }
  const res = await fetch(`https://www.pexels.com/download/video/${pexelsId}/`, { redirect: "manual", headers: UA });
  const location = res.headers.get("location");
  if (!location) throw new Error(`no download link (HTTP ${res.status})`);
  return location;
}

async function one({ id, pexelsId }) {
  const out = path.join(videos, `${id}.mp4`);
  const poster = path.join(posters, `${id}.jpg`);
  if (!force && fs.existsSync(out) && fs.existsSync(poster)) return `${id}: kept`;
  const url = await fileUrl(pexelsId);
  const scale = "scale='if(gt(iw,ih),-2,480)':'if(gt(iw,ih),480,-2)'";
  await run("ffmpeg", [
    "-y", "-loglevel", "error", "-user_agent", UA["User-Agent"],
    "-ss", "1", "-t", "6", "-i", url,
    "-an", "-vf", `${scale},fps=25`, "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p",
    "-crf", "32", "-maxrate", "450k", "-bufsize", "900k", "-preset", "slow", "-movflags", "+faststart", out,
  ]);
  await run("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.5", "-i", out, "-frames:v", "1", "-q:v", "5", poster]);
  return `${id}: ${Math.round(fs.statSync(out).size / 1024)} KB`;
}

const failed = [];
for (let i = 0; i < entries.length; i += 4) {
  const batch = entries.slice(i, i + 4);
  const results = await Promise.allSettled(batch.map(one));
  results.forEach((r, k) => {
    if (r.status === "fulfilled") console.log(r.value);
    else {
      failed.push(batch[k].id);
      console.log(`${batch[k].id}: FAILED ${r.reason?.message ?? r.reason}`);
    }
  });
}
console.log(`done: ${entries.length - failed.length}/${entries.length}${failed.length ? `, failed: ${failed.join(", ")}` : ""}`);
