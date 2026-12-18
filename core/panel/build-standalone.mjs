#!/usr/bin/env node
/**
 * Builds a single-file, backend-free render panel (out/render-panel.html).
 * The style demo is bundled into the page; rendering happens in the browser in
 * real time (deterministic seekTo + canvas.captureStream + MediaRecorder).
 *   node core/panel/build-standalone.mjs [style-id]
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const style = process.argv[2] || "stick-qa-history";
const html = fs.readFileSync(path.join(root, "styles", style, "demo/index.html"), "utf8");
const m = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!m) throw new Error("no module script in demo");
const meta = JSON.parse(fs.readFileSync(path.join(root, "styles", style, "style.json"), "utf8"));

const tmp = path.join(root, "tmp");
fs.mkdirSync(tmp, { recursive: true });
const entry = path.join(tmp, `${style}.entry.mjs`);
fs.writeFileSync(entry, m[1].replaceAll('"/core/', `"${root}/core/`));
const bundle = path.join(tmp, `${style}.bundle.js`);
execFileSync("npx", ["--yes", "esbuild", entry, "--bundle", "--minify", "--format=iife",
  "--define:window.location.search=__QS", `--outfile=${bundle}`], { cwd: root, stdio: "inherit" });

const tpl = fs.readFileSync(path.join(root, "core/panel/standalone.template.html"), "utf8");
const js = fs.readFileSync(bundle, "utf8").replace(/<\//g, "<\\/");
const out = tpl
  .replace("__TITLE__", meta.demoTitleEn || meta.titleEn || style)
  .replaceAll("__DURATION__", String(meta.duration || 24))
  .replace("__BUNDLE__", () => JSON.stringify(js).replace(/<\//g, "<\\/"));
fs.mkdirSync(path.join(root, "out"), { recursive: true });
const dest = path.join(root, "out", "render-panel.html");
fs.writeFileSync(dest, out);
console.log(dest, (out.length / 1024).toFixed(0) + " KB");
