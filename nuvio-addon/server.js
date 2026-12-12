import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 7000);
const apiKey = process.env.TMDB_API_KEY;
const manifest = JSON.parse(fs.readFileSync(path.join(here, "manifest.json"), "utf8"));

const genreIds = {
  movie: { Action:28, Comedy:35, Drama:18, Romance:10749, Thriller:53, Crime:80, Horror:27 },
  series: { Action:10759, Comedy:35, Drama:18, Romance:10749, Thriller:53, Crime:80, Mystery:9648 }
};
const sorts = {
  year_desc: "primary_release_date.desc", year_asc: "primary_release_date.asc",
  rating_desc: "vote_average.desc", rating_asc: "vote_average.asc",
  popularity_desc: "popularity.desc", popularity_asc: "popularity.asc"
};
const send = (res, code, data) => {
  res.writeHead(code, { "content-type":"application/json; charset=utf-8", "access-control-allow-origin":"*", "cache-control":"public, max-age=300" });
  res.end(JSON.stringify(data));
};
function extras(raw = "") {
  return Object.fromEntries(raw.split("&").filter(Boolean).map(part => {
    const [k, ...v] = part.split("="); return [decodeURIComponent(k), decodeURIComponent(v.join("="))];
  }));
}
async function tmdb(endpoint, params = {}) {
  if (!apiKey) throw new Error("Server is missing TMDB_API_KEY");
  const url = new URL("https://api.themoviedb.org/3" + endpoint);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("language", "en-US");
  for (const [k,v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  const response = await fetch(url);
  if (!response.ok) throw new Error("TMDB returned HTTP " + response.status);
  return response.json();
}
function toMeta(x, type) {
  const date = type === "movie" ? x.release_date : x.first_air_date;
  return {
    id: "tmdb:" + x.id, type, name: x.title || x.name || "Untitled",
    poster: x.poster_path ? "https://image.tmdb.org/t/p/w500" + x.poster_path : undefined,
    background: x.backdrop_path ? "https://image.tmdb.org/t/p/w1280" + x.backdrop_path : undefined,
    description: x.overview || "", releaseInfo: date?.slice(0,4) || "",
    released: date ? date + "T00:00:00.000Z" : undefined,
    imdbRating: Number(x.vote_average || 0).toFixed(1)
  };
}
async function getCatalog(type, extra) {
  const params = {
    with_original_language: "ta",
    sort_by: sorts[extra.sort] || "popularity.desc",
    page: Math.max(1, Math.floor(Number(extra.skip || 0) / 20) + 1),
    include_adult: "false",
    "vote_count.gte": 5
  };
  if (extra.genre && genreIds[type][extra.genre]) params.with_genres = genreIds[type][extra.genre];
  const endpoint = type === "movie" ? "/discover/movie" : "/discover/tv";
  const data = await tmdb(endpoint, params);
  return { metas: (data.results || []).map(x => toMeta(x, type)) };
}
async function getMeta(type, rawId) {
  const id = rawId.replace(/^tmdb:/, "");
  const d = await tmdb("/" + (type === "movie" ? "movie/" : "tv/") + encodeURIComponent(id), { append_to_response:"credits,videos" });
  const date = type === "movie" ? d.release_date : d.first_air_date;
  return { meta: {
    id:"tmdb:" + d.id, type, name:d.title || d.name || "Untitled",
    poster:d.poster_path ? "https://image.tmdb.org/t/p/w500" + d.poster_path : undefined,
    background:d.backdrop_path ? "https://image.tmdb.org/t/p/w1280" + d.backdrop_path : undefined,
    description:d.overview || "", releaseInfo:date?.slice(0,4) || "",
    released:date ? date + "T00:00:00.000Z" : undefined,
    imdbRating:Number(d.vote_average || 0).toFixed(1),
    genres:(d.genres || []).map(g => g.name),
    cast:(d.credits?.cast || []).slice(0,12).map(c => c.name),
    director:(d.credits?.crew || []).filter(c => c.job === "Director").map(c => c.name),
    trailers:(d.videos?.results || []).filter(v => v.site === "YouTube" && v.type === "Trailer").slice(0,3).map(v => ({source:v.key,type:"Trailer"}))
  }};
}
http.createServer(async (req,res) => {
  try {
    const parts = new URL(req.url, "http://localhost").pathname.split("/").filter(Boolean).map(decodeURIComponent);
    if (parts[0] === "manifest.json") return send(res,200,manifest);
    if (parts[0] === "catalog" && parts.length >= 3) return send(res,200,await getCatalog(parts[1],extras((parts[3] || "").replace(/\.json$/,""))));
    if (parts[0] === "meta" && parts.length >= 3) return send(res,200,await getMeta(parts[1],parts[2].replace(/\.json$/,"")));
    return send(res,404,{error:"Not found"});
  } catch (e) { return send(res,500,{error:e.message || "Internal error"}); }
}).listen(port, () => console.log("Nuvio Tamil Hub listening on " + port));