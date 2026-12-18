#!/usr/bin/env node
/**
 * explainer-video · core/panel/server.mjs
 * Live render panel: start a render from the browser and watch progress,
 * a live frame preview and an ETA countdown (Server-Sent Events).
 *
 *   npm run panel            -> http://127.0.0.1:4173
 *   PORT=8080 npm run panel
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REPO_ROOT } from "../render/server.mjs";
import { buildCompleteFilm } from "../build-film.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "127.0.0.1";
const OUT_DIR = path.join(REPO_ROOT, "out");

const jobs = new Map();
let activeJobId = null;
let seq = 0;

function listStyles() {
  const dir = path.join(REPO_ROOT, "styles");
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(dir, d.name, "demo", "index.html")))
    .map((d) => {
      let meta = {};
      try { meta = JSON.parse(fs.readFileSync(path.join(dir, d.name, "style.json"), "utf8")); } catch {}
      return { id: d.name, title: meta.titleEn || d.name, duration: meta.duration || null, supports: meta.supports || ["16:9", "9:16"] };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

function snapshot(job) {
  const now = Date.now();
  const elapsed = ((job.finishedAt || now) - job.startedAt) / 1000;
  const rate = job.renderStartedAt && job.frame > 0 ? job.frame / (((job.finishedAt || now) - job.renderStartedAt) / 1000) : 0;
  const remaining = job.state === "running" && rate > 0 ? (job.total - job.frame) / rate : null;
  return {
    id: job.id, style: job.style, aspect: job.aspect, fps: job.fps, state: job.state, stage: job.stage,
    frame: job.frame, total: job.total, rate, elapsed, remaining, serverTime: now,
    file: job.file, error: job.error,
  };
}

function broadcast(job) {
  const data = `data: ${JSON.stringify(snapshot(job))}\n\n`;
  for (const res of job.clients) res.write(data);
}

function startJob({ style, aspect, fps }) {
  const id = `job${++seq}`;
  const fileName = `${style}-${aspect.replace(":", "x")}-${id}.mp4`;
  const job = {
    id, style, aspect, fps, state: "running", stage: "qa", frame: 0, total: 0,
    startedAt: Date.now(), renderStartedAt: null, finishedAt: null,
    file: null, error: null, jpeg: null, clients: new Set(), lastPush: 0,
  };
  jobs.set(id, job);
  activeJobId = id;
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const tick = setInterval(() => broadcast(job), 500);

  buildCompleteFilm({
    target: style, aspect, fps,
    outMp4: path.join(OUT_DIR, fileName),
    onStage: (s) => { job.stage = s; if (s === "render") job.renderStartedAt = Date.now(); broadcast(job); },
    onProgress: ({ frame, total, jpeg }) => {
      job.frame = frame; job.total = total;
      const now = Date.now();
      if (now - job.lastPush > 250) { job.jpeg = jpeg; job.lastPush = now; }
    },
  }).then(() => {
    job.state = "done"; job.stage = "done"; job.file = fileName; job.frame = job.total;
  }).catch((e) => {
    job.state = "error"; job.error = String(e.message || e).slice(0, 800);
  }).finally(() => {
    job.finishedAt = Date.now(); clearInterval(tick); activeJobId = null; broadcast(job);
  });
  return job;
}

const readBody = (req) => new Promise((resolve) => {
  let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => { try { resolve(JSON.parse(b || "{}")); } catch { resolve({}); } });
});
const json = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}`);
  const p = url.pathname;
  if (req.method === "GET" && (p === "/" || p === "/index.html")) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(fs.readFileSync(path.join(__dirname, "index.html")));
  }
  if (req.method === "GET" && p === "/api/styles") return json(res, 200, listStyles());
  if (req.method === "GET" && p === "/api/active") return json(res, 200, { id: activeJobId });
  if (req.method === "POST" && p === "/api/render") {
    if (activeJobId) return json(res, 409, { error: "A render is already running.", id: activeJobId });
    const body = await readBody(req);
    const styles = listStyles();
    if (!styles.some((s) => s.id === body.style)) return json(res, 400, { error: "Unknown style." });
    const aspect = body.aspect === "9:16" ? "9:16" : "16:9";
    const fps = [24, 30, 60].includes(Number(body.fps)) ? Number(body.fps) : 30;
    return json(res, 200, snapshot(startJob({ style: body.style, aspect, fps })));
  }
  let m;
  if ((m = p.match(/^\/api\/jobs\/(job\d+)\/events$/)) && jobs.has(m[1])) {
    const job = jobs.get(m[1]);
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
    res.write(`data: ${JSON.stringify(snapshot(job))}\n\n`);
    job.clients.add(res);
    req.on("close", () => job.clients.delete(res));
    return;
  }
  if ((m = p.match(/^\/api\/jobs\/(job\d+)\/frame\.jpg$/)) && jobs.has(m[1])) {
    const job = jobs.get(m[1]);
    if (!job.jpeg) { res.writeHead(204); return res.end(); }
    res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "no-store" });
    return res.end(job.jpeg);
  }
  if ((m = p.match(/^\/out\/([\w.-]+\.mp4)$/))) {
    const f = path.join(OUT_DIR, m[1]);
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end("Not found"); }
    const size = fs.statSync(f).size;
    const range = req.headers.range && req.headers.range.match(/bytes=(\d+)-(\d*)/);
    if (range) {
      const start = Number(range[1]), end = range[2] ? Number(range[2]) : size - 1;
      res.writeHead(206, { "content-type": "video/mp4", "accept-ranges": "bytes", "content-range": `bytes ${start}-${end}/${size}`, "content-length": end - start + 1 });
      return fs.createReadStream(f, { start, end }).pipe(res);
    }
    res.writeHead(200, { "content-type": "video/mp4", "accept-ranges": "bytes", "content-length": size });
    return fs.createReadStream(f).pipe(res);
  }
  res.writeHead(404); res.end("Not found");
});

server.listen(PORT, HOST, () => console.log(`Render panel: http://${HOST}:${PORT}`));
