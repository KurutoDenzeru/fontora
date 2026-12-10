import type { APIRoute } from "astro"
import { fonts, fontsById } from "@/lib/fonts"

export function getStaticPaths() {
  return fonts.map((font) => ({ params: { id: font.id }, props: { font } }))
}

function esc(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

const stacks: Record<string, string> = {
  serif: "Georgia, 'Times New Roman', serif",
  monospace: "'Courier New', monospace",
  handwriting: "'Segoe Script', cursive",
  display: "Arial Black, sans-serif",
  "sans-serif": "Arial, Helvetica, sans-serif",
  icons: "Arial, sans-serif",
}

export const GET: APIRoute = ({ props }) => {
  const font = props.font ?? fontsById.get(props.font?.id ?? "")
  if (!font) return new Response("Not found", { status: 404 })
  const stack = stacks[font.category] ?? stacks["sans-serif"]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#0a0a0a"/><text x="80" y="300" font-family="${esc(stack)}" font-size="110" fill="#fafafa">${esc(font.family)}</text><text x="80" y="380" font-family="Arial, sans-serif" font-size="36" fill="#a3a3a3">${esc(font.category)} · ${font.weights.length} weights · ${esc(font.license)}</text><text x="80" y="560" font-family="Arial, sans-serif" font-size="28" fill="#737373">Fontora — ${esc(font.family)} specimen</text></svg>`
  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=86400",
    },
  })
}
