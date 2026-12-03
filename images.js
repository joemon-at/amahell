// Vercel serverless function: POST /api/images
// Request:  { "queries": ["Toothbrush", "Rubber Duck"] }   (max 20)
// Response: { "images": [ "https://...jpg" | null, ... ] }  same order as queries

import { findImage } from "../lib/images.js";

const cache = new Map();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const queries = req.body?.queries;
  if (
    !Array.isArray(queries) ||
    queries.length < 1 ||
    queries.length > 20 ||
    !queries.every((q) => typeof q === "string" && q.length > 0 && q.length <= 60)
  ) {
    return res.status(400).json({ error: "Invalid request" });
  }

  const images = await Promise.all(
    queries.map(async (q) => {
      const key = q.toLowerCase();
      if (!cache.has(key)) {
        if (cache.size > 500) cache.clear();
        cache.set(key, await findImage(q));
      }
      return cache.get(key);
    })
  );

  return res.status(200).json({ images });
}
