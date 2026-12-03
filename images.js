// Finds a photo for a product name using Wikimedia Commons (photos) and
// English Wikipedia (article lead images). No API key needed.
// Returns null only if every search variant comes back empty.

const UA = "product-finder/1.0 (personal project)";
const COMMONS = "https://commons.wikimedia.org/w/api.php";
const WIKIPEDIA = "https://en.wikipedia.org/w/api.php";

const cache = new Map();

async function apiGet(base, params) {
  const qs = new URLSearchParams({ action: "query", format: "json", ...params });
  const r = await fetch(`${base}?${qs}`, { headers: { "User-Agent": UA } });
  if (!r.ok) return null;
  return r.json();
}

function pagesOf(data) {
  return Object.values(data?.query?.pages ?? {}).sort((a, b) => a.index - b.index);
}

async function commonsPhoto(term) {
  const data = await apiGet(COMMONS, {
    generator: "search",
    gsrsearch: `filetype:bitmap ${term}`,
    gsrnamespace: "6",
    gsrlimit: "8",
    prop: "imageinfo",
    iiprop: "url",
    iiurlwidth: "400",
  });
  for (const p of pagesOf(data)) {
    const url = p.imageinfo?.[0]?.thumburl;
    if (url) return url;
  }
  return null;
}

async function articlePhoto(term) {
  const data = await apiGet(WIKIPEDIA, {
    generator: "search",
    gsrsearch: term,
    gsrnamespace: "0",
    gsrlimit: "5",
    prop: "pageimages",
    piprop: "thumbnail",
    pithumbsize: "400",
  });
  for (const p of pagesOf(data)) {
    const url = p.thumbnail?.source;
    if (url) return url;
  }
  return null;
}

// Simpler or broader versions of the same name, tried in order.
function variants(query) {
  const q = query.trim();
  const words = q.split(/\s+/);
  const list = [q];
  if (words.length > 1) list.push(words[words.length - 1]); // "Dog Brush" -> "Brush"
  list.push(`${q} product`);
  if (words.length > 1) list.push(words[0]);
  return [...new Set(list)];
}

async function safe(fn) {
  try {
    return await fn();
  } catch {
    return null;
  }
}

export async function findImage(query) {
  const key = query.trim().toLowerCase();
  if (cache.has(key)) return cache.get(key);

  for (const term of variants(query)) {
    const [photo, article] = await Promise.all([
      safe(() => commonsPhoto(term)),
      safe(() => articlePhoto(term)),
    ]);
    const url = photo ?? article;
    if (url) {
      if (cache.size > 1000) cache.clear();
      cache.set(key, url);
      return url;
    }
  }
  return null; // misses are not cached, so a later try can succeed
}
