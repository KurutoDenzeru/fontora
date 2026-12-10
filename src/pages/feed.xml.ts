import type { APIRoute } from "astro"
import { fonts } from "@/lib/fonts"

function esc(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
}

export const GET: APIRoute = ({ site }) => {
  const base = (site?.href ?? "https://fontora.vercel.app").replace(/\/$/, "")
  const newest = [...fonts]
    .sort((a, b) => b.lastModified.localeCompare(a.lastModified))
    .slice(0, 20)
  const items = newest
    .map(
      (f) =>
        `    <item><title>${esc(f.family)}</title><link>${base}/fonts/${f.id}/</link><guid>${base}/fonts/${f.id}/</guid><pubDate>${new Date(`${f.lastModified}T00:00:00Z`).toUTCString()}</pubDate><description>${esc(f.family)} — ${f.category}, ${f.weights.length} weights, ${f.license}.</description></item>`
    )
    .join("\n")
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n<title>Fontora — newest families</title>\n<link>${base}/</link>\n<description>Latest open-source font families in the Fontora catalog.</description>\n${items}\n</channel></rss>\n`
  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "access-control-allow-origin": "*",
    },
  })
}
