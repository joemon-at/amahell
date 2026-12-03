// Finds a square product photo on Pexels for a search term.
// Needs the PEXELS_API_KEY environment variable. Returns null if none found.
// Results are cached in memory so repeated searches don't use the rate limit.

const cache = new Map();

export async function findImage(query) {
  const key = query.trim().toLowerCase();
  if (cache.has(key)) return cache.get(key);

  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) {
    console.warn("PEXELS_API_KEY is not set; no photos will be returned");
    return null;
  }

  let url = null;
  try {
    const params = new URLSearchParams({
      query,
      per_page: "3",
      orientation: "square",
    });
    const r = await fetch(`https://api.pexels.com/v1/search?${params}`, {
      headers: { Authorization: apiKey },
    });
    if (r.status === 429) return null; // rate limited: don't cache, try again later
    if (!r.ok) return null;
    const data = await r.json();
    url = data?.photos?.[0]?.src?.medium ?? null;
  } catch {
    return null;
  }

  if (cache.size > 500) cache.clear();
  cache.set(key, url);
  return url;
}
