import type { APIRoute } from "astro"
import {
  embedCssUrl,
  filterFonts,
  fonts,
  sortFonts,
  type SortKey,
} from "@/lib/fonts"

export const GET: APIRoute = ({ url }) => {
  const params = url.searchParams
  const limit = Math.min(
    Math.max(Number(params.get("limit") ?? 50) || 50, 1),
    500
  )
  const offset = Math.max(Number(params.get("offset") ?? 0) || 0, 0)
  const sort = (params.get("sort") ?? "alpha") as SortKey
  const variable = params.get("variable")

  let list = filterFonts(fonts, {
    query: params.get("q") ?? undefined,
    categories: params.get("category")
      ? params.get("category")!.split(",").filter(Boolean)
      : undefined,
    subset: params.get("subset") ?? undefined,
    license: params.get("license") ?? undefined,
  })
  if (variable === "true") list = list.filter((f) => f.variable)
  if (variable === "false") list = list.filter((f) => !f.variable)
  list = sortFonts(
    list,
    ["alpha", "newest", "styles", "popular"].includes(sort) ? sort : "alpha"
  )

  const page = list.slice(offset, offset + limit)
  return new Response(
    JSON.stringify({
      count: list.length,
      total: fonts.length,
      limit,
      offset,
      embedHost: "https://api.fonts.coollabs.io",
      fonts: page.map((f) => ({
        ...f,
        url: `/fonts/${f.id}/`,
        embedCssUrl: embedCssUrl([
          {
            family: f.family,
            weights: [400, 700].filter((w) => f.weights.includes(w)),
          },
        ]),
      })),
    }),
    {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "access-control-allow-origin": "*",
      },
    }
  )
}
