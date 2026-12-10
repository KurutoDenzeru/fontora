import fontsData from "@/data/fonts.json"
import variableAxisMap from "@/data/variable-axis-map.json"

export interface FontAxis {
  min: number
  max: number
  default: number
  step: number
}

export interface FontMeta {
  id: string
  family: string
  category: string
  subsets: string[]
  defSubset?: string
  weights: number[]
  styles: string[]
  variable: boolean
  axes?: Record<string, FontAxis>
  lastModified: string
  license: string
  designer?: string
  popularity?: number
  classifications?: string[]
  stroke?: string
  source?: string
  version?: string
}

export const fonts = fontsData as FontMeta[]

export const fontsById = new Map(fonts.map((f) => [f.id, f]))

export const categories = [...new Set(fonts.map((f) => f.category))].sort()

/** Writing systems ranked by family coverage, latin first. */
export const subsets: Array<{ id: string; count: number }> = (() => {
  const counts: Record<string, number> = {}
  for (const f of fonts)
    for (const s of f.subsets) counts[s] = (counts[s] ?? 0) + 1
  return Object.entries(counts)
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) =>
      a.id === "latin" ? -1 : b.id === "latin" ? 1 : b.count - a.count
    )
})()

/** Total style variants (weights x styles), the "Number of styles" property. */
export function styleCount(font: FontMeta): number {
  return font.weights.length * font.styles.length
}

export const MAX_STYLE_COUNT = Math.max(...fonts.map(styleCount))

/** Sidebar filter bundle shared by the catalog browser and filter sidebar. */
export interface SidebarFilters {
  categories: string[]
  subset: string
  appearance: AppearanceTag[]
  minStyles: number
  license: string
}

export const EMPTY_FILTERS: SidebarFilters = {
  categories: [],
  subset: "all",
  appearance: [],
  minStyles: 1,
  license: "all",
}

export const licenses: Array<{ id: string; count: number }> = (() => {
  const counts: Record<string, number> = {}
  for (const f of fonts) counts[f.license] = (counts[f.license] ?? 0) + 1
  return Object.entries(counts)
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count)
})()

/** Appearance tags derived from real axis metadata and family naming, not editorial guesswork. */
export type AppearanceTag =
  | "variable"
  | "rounded"
  | "condensed"
  | "wide"
  | "slanted"

export const APPEARANCE_TAGS: AppearanceTag[] = [
  "variable",
  "rounded",
  "condensed",
  "wide",
  "slanted",
]

export function hasAppearance(font: FontMeta, tag: AppearanceTag): boolean {
  switch (tag) {
    case "variable":
      return font.variable
    case "rounded":
      return font.axes?.ROND !== undefined || font.id.includes("rounded")
    case "condensed":
      return (
        (font.axes?.wdth !== undefined && font.axes.wdth.min < 90) ||
        font.id.includes("condensed")
      )
    case "wide":
      return font.axes?.wdth !== undefined && font.axes.wdth.max > 110
    case "slanted":
      return font.axes?.slnt !== undefined
  }
}

/** CSS fallback stack per Google category, so previews degrade gracefully. */
export function fallbackStack(category: string): string {
  switch (category) {
    case "serif":
      return "Georgia, 'Times New Roman', serif"
    case "monospace":
      return "'Courier New', monospace"
    case "handwriting":
      return "cursive"
    case "display":
    case "sans-serif":
    default:
      return "system-ui, sans-serif"
  }
}

// Primary Fontsource CDN (jsDelivr) and opensource fallbacks
const PRIMARY_CDN = "https://cdn.jsdelivr.net/fontsource/fonts"
const FALLBACK_NPM = "https://cdn.jsdelivr.net/npm/@fontsource"
const FALLBACK_NPM_VAR = "https://cdn.jsdelivr.net/npm/@fontsource-variable"

function effectiveSubset(
  font: Pick<FontMeta, "subsets" | "defSubset">,
  requested: string
): string {
  if (font.subsets.includes(requested)) return requested
  if (font.defSubset && font.subsets.includes(font.defSubset))
    return font.defSubset
  if (font.subsets.includes("latin")) return "latin"
  return font.subsets[0] ?? requested
}

/** Static weight file: fonts/{id}@latest/{subset}-{weight}-{style}.woff2 */
export function staticFontUrl(
  font: Pick<FontMeta, "id">,
  weight = 400,
  style: "normal" | "italic" = "normal",
  subset = "latin"
): string {
  return `${PRIMARY_CDN}/${font.id}@latest/${subset}-${weight}-${style}.woff2`
}

/** All candidate URLs for a static weight, tried in order until one loads. */
export function staticFontCandidates(
  font: Pick<FontMeta, "id" | "subsets" | "defSubset">,
  weight = 400,
  style: "normal" | "italic" = "normal",
  subset = "latin"
): string[] {
  const eff = effectiveSubset(font, subset)
  const id = font.id
  const file = `${eff}-${weight}-${style}.woff2`
  const candidates = [
    `${PRIMARY_CDN}/${id}@latest/${file}`,
    `${FALLBACK_NPM}/${id}@latest/files/${id}-${file}`,
  ]
  // If requested subset wasn't available, also try original requested as fallback
  if (eff !== subset) {
    const origFile = `${subset}-${weight}-${style}.woff2`
    candidates.push(`${PRIMARY_CDN}/${id}@latest/${origFile}`)
  }
  return [...new Set(candidates)]
}

/**
 * Variable font file containing every axis: fonts/{id}:vf@latest/{subset}-standard-{style}.woff2
 * Single-axis files (wght, opsz, …) also exist, but `standard` covers playground use.
 */
export function variableFontUrl(
  font: Pick<FontMeta, "id" | "axes">,
  style: "normal" | "italic" = "normal",
  subset = "latin"
): string {
  // Use the precomputed correct axis from variable-axis-map.json (derived from
  // @fontsource-variable index.css). This avoids the previous 4×404 fallback
  // chain (standard/full/wght trial) that polluted the console.
  const mapped = (variableAxisMap as Record<string, string>)[font.id]
  const axes = font.axes
    ? Object.keys(font.axes).map((a) => a.toLowerCase())
    : []
  const axis = (
    mapped ??
    axes.find((a) => a !== "wght") ??
    (axes.includes("wght") ? "wght" : "standard")
  ).toLowerCase()
  const file = `${subset}-${axis}-${style}.woff2`
  return `${PRIMARY_CDN}/${font.id}:vf@latest/${file}`
}

/** All candidate URLs for a variable file, tried in order. */
export function variableFontCandidates(
  font: Pick<FontMeta, "id" | "subsets" | "defSubset" | "axes">,
  style: "normal" | "italic" = "normal",
  subset = "latin"
): string[] {
  const eff = effectiveSubset(font, subset)
  const id = font.id
  // Precomputed correct axis from @fontsource-variable index.css (see
  // src/data/variable-axis-map.json). This is the single file that is known
  // to exist for `latin` at the CDN (wght for 549 fonts, morf/opsz/year/elsh/
  // full/wdth for the rest). Using one correct URL eliminates the previous
  // 4×404 trial chain (standard/full/wght) that spammed the console.
  const mapped = (variableAxisMap as Record<string, string>)[id]
  const rawAxes = font.axes ? Object.keys(font.axes) : []
  const axesLower = rawAxes.map((a) => a.toLowerCase())
  const correctAxis = (
    mapped ??
    axesLower.find((a) => a !== "wght") ??
    (axesLower.includes("wght") ? "wght" : "standard")
  ).toLowerCase()
  const file = `${eff}-${correctAxis}-${style}.woff2`
  const staticFall = `${eff}-400-${style}.woff2`
  // Only the correct variable file + static fallback — no multi-candidate 404 chain.
  return [
    `${PRIMARY_CDN}/${id}:vf@latest/${file}`,
    `${FALLBACK_NPM_VAR}/${id}@latest/files/${id}-${file}`,
    // Ultimate fallback: static 400 so preview still renders even if variable is missing
    `${PRIMARY_CDN}/${id}@latest/${staticFall}`,
    `${FALLBACK_NPM}/${id}@latest/files/${id}-${staticFall}`,
  ]
}

/** Stylesheet URL listing every weight/style of one family (for detail pages). */
export function familyCssUrls(font: FontMeta, subset = "latin"): string[] {
  if (font.variable) {
    return font.styles.map((style) =>
      variableFontUrl(font, style as "normal" | "italic", subset)
    )
  }
  return font.weights.flatMap((weight) =>
    font.styles.map((style) =>
      staticFontUrl(font, weight, style as "normal" | "italic", subset)
    )
  )
}

/** Embed snippet hosts: Coollabs Fonts, a privacy-friendly drop-in for the Google Fonts CSS2 API. */
export const EMBED_API_HOST = "https://api.fonts.coollabs.io"
export const EMBED_CDN_HOST = "https://cdn.fonts.coollabs.io"

/** CSS2-compatible embed URL for user-facing copy-paste snippets. */
export function embedCssUrl(
  selected: Array<{
    family: string
    weights?: number[]
    range?: [number, number]
    text?: string
  }>
): string {
  const params = selected
    .map(({ family, weights, range }) => {
      const name = family.replace(/ /g, "+")
      if (range) return `family=${name}:wght@${range[0]}..${range[1]}`
      if (!weights?.length) return `family=${name}`
      const sorted = [...weights].sort((a, b) => a - b)
      return `family=${name}:wght@${sorted.join(";")}`
    })
    .join("&")
  const text = selected.find((s) => s.text?.trim())?.text?.trim()
  // oxlint-disable-next-line typescript/no-misused-spread -- code points intended
  const uniqueText = text ? [...new Set([...text])].join("") : ""
  const textParam = uniqueText ? `&text=${encodeURIComponent(uniqueText)}` : ""
  return `${EMBED_API_HOST}/css2?${params}${textParam}&display=swap`
}

export function fontsourcePackage(
  font: Pick<FontMeta, "id" | "variable">
): string {
  return font.variable
    ? `@fontsource-variable/${font.id}`
    : `@fontsource/${font.id}`
}

export function npmInstallSnippet(selected: FontMeta[]): string {
  const pkgs = [...new Set(selected.map(fontsourcePackage))]
  return `npm install ${pkgs.join(" ")}`
}

export function fontCssImportSnippet(font: FontMeta): string {
  return font.variable
    ? `import "${fontsourcePackage(font)}";`
    : `import "${fontsourcePackage(font)}/400.css";\nimport "${fontsourcePackage(font)}/700.css";`
}

export function cssVariableSnippet(selected: FontMeta[]): string {
  const vars = selected.map(
    (f) => `  --font-${f.id}: '${f.family}', ${fallbackStack(f.category)};`
  )
  return `:root {\n${vars.join("\n")}\n}`
}

export function tailwindSnippet(selected: FontMeta[]): string {
  const theme = selected.map(
    (f) => `  --font-${f.id}: '${f.family}', ${fallbackStack(f.category)};`
  )
  return `@theme {\n${theme.join("\n")}\n}\n\n/* Tailwind v3: extend fontFamily in tailwind.config */\n// fontFamily: { ${selected.map((f) => `'${f.id}': ['${f.family}', ${fallbackStack(f.category).split(", ")[0]}]`).join(", ")} }`
}

export function fontFaceSnippet(font: FontMeta, weights?: number[]): string {
  if (font.variable) {
    const url = variableFontUrl(font, "normal", font.defSubset ?? "latin")
    const wght = font.axes?.wght
    const range = wght ? `font-weight: ${wght.min} ${wght.max};` : ""
    return `@font-face {\n  font-family: '${font.family}';\n  src: url('${url}') format('woff2');\n  ${range}\n  font-display: swap;\n}`
  }
  const chosen = weights?.length
    ? weights
    : font.weights.filter((w) => [400, 500, 700].includes(w))
  const list = chosen.length ? chosen : [400]
  return list
    .map((w) => {
      const url = staticFontUrl(font, w, "normal", font.defSubset ?? "latin")
      return `@font-face {\n  font-family: '${font.family}';\n  src: url('${url}') format('woff2');\n  font-weight: ${w};\n  font-display: swap;\n}`
    })
    .join("\n")
}

export function preloadSnippet(font: FontMeta): string {
  const url = font.variable
    ? variableFontUrl(font, "normal", font.defSubset ?? "latin")
    : staticFontUrl(
        font,
        font.weights.includes(400) ? 400 : (font.weights[0] ?? 400),
        "normal",
        font.defSubset ?? "latin"
      )
  return `<link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin />`
}

/** Files a user can download for one family from the Fontsource CDN. */
export function downloadFiles(font: FontMeta, weights?: number[]): string[] {
  if (font.variable)
    return [variableFontUrl(font, "normal", font.defSubset ?? "latin")]
  const chosen = weights?.length ? weights : font.weights
  return chosen.map((w) =>
    staticFontUrl(font, w, "normal", font.defSubset ?? "latin")
  )
}

export type SortKey = "alpha" | "newest" | "styles" | "popular"

export function sortFonts(list: FontMeta[], key: SortKey): FontMeta[] {
  const sorted = [...list]
  switch (key) {
    case "newest":
      sorted.sort((a, b) => b.lastModified.localeCompare(a.lastModified))
      break
    case "styles":
      sorted.sort(
        (a, b) =>
          b.weights.length * b.styles.length -
          a.weights.length * a.styles.length
      )
      break
    case "popular":
      sorted.sort(
        (a, b) =>
          (a.popularity ?? 99999) - (b.popularity ?? 99999) ||
          a.family.localeCompare(b.family)
      )
      break
    case "alpha":
    default:
      sorted.sort((a, b) => a.family.localeCompare(b.family))
  }
  return sorted
}

export interface FontFilter {
  query?: string
  categories?: string[]
  subset?: string
  appearance?: AppearanceTag[]
  minStyles?: number
  license?: string
}

function fuzzyIncludes(haystack: string, needle: string): boolean {
  if (haystack.includes(needle)) return true
  let i = 0
  for (const ch of haystack) {
    if (ch === needle[i]) i++
    if (i === needle.length) return true
  }
  return false
}

export function matchesQuery(font: FontMeta, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!tokens.length) return true
  const haystack = [
    font.family,
    font.designer ?? "",
    font.category,
    ...(font.classifications ?? []),
  ]
    .join(" ")
    .toLowerCase()
  return tokens.every((token) => fuzzyIncludes(haystack, token))
}

export function filterFonts(list: FontMeta[], filter: FontFilter): FontMeta[] {
  const query = filter.query?.trim().toLowerCase()
  return list.filter((f) => {
    if (filter.categories?.length && !filter.categories.includes(f.category))
      return false
    if (filter.subset && !f.subsets.includes(filter.subset)) return false
    if (filter.minStyles && styleCount(f) < filter.minStyles) return false
    if (
      filter.license &&
      filter.license !== "all" &&
      f.license !== filter.license
    )
      return false
    if (filter.appearance?.some((tag) => !hasAppearance(f, tag))) return false
    if (query && !matchesQuery(f, query)) return false
    return true
  })
}

/** Same-category neighbours scored by shared subsets, stroke, and classifications. */
export function similarFonts(font: FontMeta, limit = 8): FontMeta[] {
  return fonts
    .filter((f) => f.id !== font.id)
    .map((f) => {
      let score = 0
      if (f.category === font.category) score += 40
      score += f.subsets.filter((s) => font.subsets.includes(s)).length * 6
      if (font.stroke && f.stroke === font.stroke) score += 10
      score +=
        (f.classifications ?? []).filter((c) =>
          (font.classifications ?? []).includes(c)
        ).length * 5
      if (f.variable === font.variable) score += 4
      score += Math.max(
        0,
        10 -
          Math.abs(
            f.weights[f.weights.length - 1] -
              font.weights[font.weights.length - 1]
          ) /
            100
      )
      return { f, score: score - (f.popularity ?? 9999) / 100000 }
    })
    .sort((a, b) => b.score - a.score || a.f.family.localeCompare(b.f.family))
    .slice(0, limit)
    .map((x) => x.f)
}

/** Complementary pair candidates: contrast category plus popularity, curated pairs win in the page. */
export function pairCandidates(font: FontMeta, limit = 4): FontMeta[] {
  const wanted: Record<string, string[]> = {
    serif: ["sans-serif", "monospace"],
    "sans-serif": ["serif", "monospace"],
    monospace: ["sans-serif", "serif"],
    display: ["sans-serif"],
    handwriting: ["sans-serif", "serif"],
    icons: ["sans-serif"],
  }
  const cats = wanted[font.category] ?? []
  return fonts
    .filter((f) => f.id !== font.id && cats.includes(f.category))
    .sort((a, b) => (a.popularity ?? 99999) - (b.popularity ?? 99999))
    .slice(0, limit)
}

export function trendingFonts(limit = 12): FontMeta[] {
  return [...fonts]
    .sort((a, b) => (a.popularity ?? 99999) - (b.popularity ?? 99999))
    .slice(0, limit)
}

export const SPECIMEN_DEFAULT = "The quick brown fox jumps over the lazy dog"
