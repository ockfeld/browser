import fs from "node:fs";

const API_KEY = process.env.FLICKR_API_KEY;
const USER_ID = process.env.FLICKR_USER_ID;
const OUT_FILE = process.argv[2] || "./raw_data.json";

if (!API_KEY || !USER_ID) {
  console.error("Set FLICKR_API_KEY and FLICKR_USER_ID in PowerShell first.");
  process.exit(1);
}

const EXTRAS = "date_taken,description,views,url_m,url_l,url_o";
const all = [];
let page = 1;
let pages = 1;

while (page <= pages) {
  const url = new URL("https://api.flickr.com/services/rest/");
  url.searchParams.set("method", "flickr.people.getPublicPhotos");
  url.searchParams.set("api_key", API_KEY);
  url.searchParams.set("user_id", USER_ID);
  url.searchParams.set("extras", EXTRAS);
  url.searchParams.set("per_page", "500");
  url.searchParams.set("page", String(page));
  url.searchParams.set("format", "json");
  url.searchParams.set("nojsoncallback", "1");

  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} on page ${page}`);
  const data = await res.json();
  if (data.stat !== "ok") throw new Error(data.message || "Flickr API error");

  const photos = data.photos;
  pages = photos.pages;

  for (const p of photos.photo) {
    all.push({
      id: p.id,
      title: p.title || "",
      desc: p.description?._content || "",
      taken: p.datetaken || "",
      album: "",
      views: Number(p.views) || 0,
      faves: 0,
      page: `https://www.flickr.com/photos/${USER_ID}/${p.id}/`,
      img: p.url_m || p.url_l || p.url_o || ""
    });
  }

  console.log(`Fetched page ${page}/${pages} (${all.length} total)`);
  page += 1;
}

fs.writeFileSync(OUT_FILE, JSON.stringify(all, null, 2) + "\n", "utf8");
console.log(`Wrote ${all.length} records to ${OUT_FILE}`);