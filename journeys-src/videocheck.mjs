// Decodes every recording with ffmpeg/ffprobe and measures what is actually inside: duration, size, decoded frames, how many distinct scene changes, and whether the picture is not blank.
// A recording "plays" only if it decodes, has motion, and is not a single static or black frame. Run in CI before build.mjs (ffmpeg is on the runner).
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
const OUT = process.env.JR_OUT || 'jr-out'; const dir = path.join(OUT, 'video'); const res = {};
if (!existsSync(dir)) { console.log('no videos'); process.exit(0); }
mkdirSync(path.join(OUT, 'assets'), { recursive: true });
for (const f of readdirSync(dir).filter(x => x.endsWith('.webm'))) {
  const file = path.join(dir, f); const r = { file: 'video/' + f };
  try {
    const pr = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,nb_read_frames:format=duration', '-of', 'json', file], { encoding: 'utf8' }));
    r.codec = pr.streams[0].codec_name; r.w = pr.streams[0].width; r.h = pr.streams[0].height; r.frames = +pr.streams[0].nb_read_frames || 0; r.duration = +(+pr.format.duration).toFixed(1) || (r.frames / 25);
    const sc = spawnSync('ffmpeg', ['-v', 'info', '-i', file, '-vf', "select='gt(scene,0.015)',showinfo", '-f', 'null', '-'], { encoding: 'utf8' }); r.sceneChanges = ((sc.stderr || '').match(/pts_time/g) || []).length;
    const bl = spawnSync('ffmpeg', ['-v', 'info', '-i', file, '-vf', 'blackdetect=d=1:pix_th=0.1', '-f', 'null', '-'], { encoding: 'utf8' }); r.blackSeconds = +(((bl.stderr || '').match(/black_duration:([\d.]+)/g) || []).reduce((a, x) => a + +x.split(':')[1], 0)).toFixed(1);
    r.frameFiles = []; const n = 6;
    for (let i = 0; i < n; i++) { const t = (r.duration * (i + 0.5)) / n, tmp = path.join(OUT, '_vf.jpg'); spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', file, '-frames:v', '1', '-q:v', '5', tmp]); if (existsSync(tmp)) { const b = readFileSync(tmp); const h = createHash('sha1').update(b).digest('hex').slice(0, 16); writeFileSync(path.join(OUT, 'assets', h + '.jpg'), b); r.frameFiles.push({ t: +t.toFixed(1), file: `assets/${h}.jpg` }); } }
    r.distinctFrames = new Set(r.frameFiles.map(x => x.file)).size;
    r.verdict = r.frames > 30 && r.duration >= 3 && r.sceneChanges >= 3 && r.distinctFrames >= 3 && r.blackSeconds < r.duration * 0.5 ? 'plays-with-motion' : 'suspect';
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 120); r.verdict = 'undecodable'; }
  res[f] = r;
}
writeFileSync(path.join(OUT, 'data', 'videocheck.json'), JSON.stringify({ videocheck: res, meta: { part: 'videocheck', capturedAt: new Date().toISOString() } }));
console.log(Object.entries(res).map(([k, v]) => `${k}: ${v.verdict} ${v.duration}s ${v.w}x${v.h} scenes=${v.sceneChanges} distinct=${v.distinctFrames}`).join('\n'));
