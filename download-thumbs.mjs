import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const INPUT_PATH = process.argv[2] || "./raw_data.json";
const OUT_DIR = process.argv[3] || "./thumbs";
const MANIFEST_PATH = process.argv[4] || path.join(path.dirname(path.resolve(OUT_DIR)), "thumbs-manifest.json");

const DELAY_MS = 3500;
const MAX_BACKOFF_MS = 120000;
const FETCH_TIMEOUT_MS = 15000;
const MAX_ITEM_ATTEMPTS = 3;
const MAX_CONSECUTIVE_429 = 8;

fs.mkdirSync(OUT_DIR, { recursive: true });

function loadRawData(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  if (filePath.endsWith(".json")) {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : parsed.RAW_DATA || [];
  }
  const normalized = raw.replace(/^\s*(?:const|let|var)\s+RAW_DATA\s*=/m, "RAW_DATA =");
  const sandbox = { RAW_DATA: [] };
  vm.runInNewContext(normalized, sandbox, { timeout: 5000 });
  return Array.isArray(sandbox.RAW_DATA) ? sandbox.RAW_DATA : [];
}

function extFromUrl(url) {
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const ext = path.extname(pathname);
    return [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext) ? ext : ".jpg";
  } catch {
    return ".jpg";
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function jitterMs(maxJitter = 3000) {
  return Math.floor(Math.random() * maxJitter);
}

function writeManifest(items, outDir, manifestPath) {
  const manifest = {};
  const dirName = path.basename(outDir);

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const id = String(item?.id ?? i).replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileName = `${id}${extFromUrl(item?.img || "")}`;
    const fullPath = path.join(outDir, fileName);

    if (fs.existsSync(fullPath) && fs.statSync(fullPath).size > 0) {
      manifest[String(item?.id ?? i)] = `./${dirName}/${fileName}`;
    }
  }

  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  console.log(`Wrote ${Object.keys(manifest).length} entries to ${manifestPath}`);
}

async function run() {
  const items = loadRawData(INPUT_PATH);
  let backoffMs = DELAY_MS;
  let consecutive429 = 0;
  let stopRequested = false;
  let circuitTripped = false;

  const onSigint = () => {
    if (!stopRequested) {
      stopRequested = true;
      console.warn("\nCtrl+C received — finishing current step and writing thumbs-manifest.json...");
    } else {
      writeManifest(items, OUT_DIR, MANIFEST_PATH);
      process.exit(130);
    }
  };

  process.on("SIGINT", onSigint);

  try {
    for (let i = 0; i < items.length; i++) {
      if (stopRequested || circuitTripped) break;

      const item = items[i];
      const url = item?.img;
      if (!url) continue;

      const id = String(item.id ?? i).replace(/[^a-zA-Z0-9_-]/g, "_");
      const outFile = path.join(OUT_DIR, `${id}${extFromUrl(url)}`);
      const tmpFile = `${outFile}.part`;

      if (fs.existsSync(outFile) && fs.statSync(outFile).size > 0) {
        continue;
      }

      let saved = false;
      for (let attempt = 1; attempt <= MAX_ITEM_ATTEMPTS; attempt++) {
        if (stopRequested || circuitTripped) break;

        try {
          const res = await fetch(url, {
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            headers: {
              "User-Agent": "Mozilla/5.0 (compatible; local-archive-mirror/1.0)"
            }
          });

          if (res.status === 429 || res.status === 503) {
            consecutive429 += 1;
            if (consecutive429 >= MAX_CONSECUTIVE_429) {
              console.warn(`[${i + 1}/${items.length}] ${id}: hit ${consecutive429} consecutive HTTP ${res.status} responses — stopping early to save manifest.`);
              circuitTripped = true;
              break;
            }

            const retryAfter = Number(res.headers.get("retry-after"));
            const baseWait = Number.isFinite(retryAfter) && retryAfter > 0
              ? retryAfter * 1000
              : Math.min(backoffMs * 2, MAX_BACKOFF_MS);
            const wait = Math.min(baseWait + jitterMs(3000), MAX_BACKOFF_MS);

            console.warn(`[${i + 1}/${items.length}] ${id}: attempt ${attempt}/${MAX_ITEM_ATTEMPTS} HTTP ${res.status}, backing off ${Math.round(wait / 1000)}s`);
            backoffMs = wait;
            await sleep(wait);
            continue;
          }

          consecutive429 = 0;

          if (!res.ok) {
            console.warn(`[${i + 1}/${items.length}] ${id}: HTTP ${res.status}, skipping`);
            break;
          }

          const buf = Buffer.from(await res.arrayBuffer());
          fs.writeFileSync(tmpFile, buf);
          fs.renameSync(tmpFile, outFile);
          backoffMs = DELAY_MS;
          saved = true;
          console.log(`[${i + 1}/${items.length}] saved ${path.basename(outFile)}`);
          break;
        } catch (err) {
          const reason = err?.name === "TimeoutError" ? `timeout after ${FETCH_TIMEOUT_MS}ms` : err.message;
          console.warn(`[${i + 1}/${items.length}] ${id}: attempt ${attempt}/${MAX_ITEM_ATTEMPTS} ${reason}`);
          if (attempt < MAX_ITEM_ATTEMPTS) {
            await sleep(DELAY_MS + jitterMs(1500));
          }
        }
      }

      if (!saved && !circuitTripped && !stopRequested) {
        console.warn(`[${i + 1}/${items.length}] ${id}: exhausted ${MAX_ITEM_ATTEMPTS} attempts, moving on`);
      }

      if (stopRequested || circuitTripped) break;
      await sleep(DELAY_MS + jitterMs(1500));
    }
  } finally {
    process.off("SIGINT", onSigint);
    writeManifest(items, OUT_DIR, MANIFEST_PATH);
  }
}

run();
