// Finds a small photo URL for a search term on Wikimedia Commons.
// No API key needed. Returns null if nothing suitable is found.

const UA = "product-finder/1.0 (personal project)";

export async function findImage(query) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `filetype:bitmap ${query}`,
    gsrnamespace: "6",
    gsrlimit: "5",
    prop: "imageinfo",
    iiprop: "url",
    iiurlwidth: "400",
  });

  try {
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
      headers: { "User-Agent": UA },
    });
    if (!r.ok) return null;
    const data = await r.json();
    const pages = Object.values(data?.query?.pages ?? {}).sort((a, b) => a.index - b.index);
    for (const p of pages) {
      const url = p.imageinfo?.[0]?.thumburl;
      if (url) return url;
    }
    return null;
  } catch {
    return null;
  }
}
