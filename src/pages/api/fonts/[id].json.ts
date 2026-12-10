import type { APIRoute } from "astro"
import { embedCssUrl, fonts, fontsById } from "@/lib/fonts"

export function getStaticPaths() {
  return fonts.map((font) => ({ params: { id: font.id } }))
}
export const GET: APIRoute = ({ params }) => {
  const font = params.id ? fontsById.get(params.id) : undefined
  if (!font) {
    return new Response(JSON.stringify({ error: "Font not found" }), {
      status: 404,
      headers: { "content-type": "application/json; charset=utf-8" },
    })
  }
  return new Response(
    JSON.stringify({
      ...font,
      url: `/fonts/${font.id}/`,
      embedCssUrl: embedCssUrl([
        font.variable && font.axes?.wght
          ? {
              family: font.family,
              range: [font.axes.wght.min, font.axes.wght.max],
            }
          : {
              family: font.family,
              weights: [400, 700].filter((w) => font.weights.includes(w)),
            },
      ]),
      embedHost: "https://api.fonts.coollabs.io",
    }),
    {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "access-control-allow-origin": "*",
      },
    }
  )
}
