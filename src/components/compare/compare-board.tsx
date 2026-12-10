import { useCallback, useEffect, useMemo, useState } from "react"
import { X } from "lucide-react"
import { ensureFont, familyCss } from "@/lib/font-loader"
import {
  fonts,
  fontsById,
  matchesQuery,
  SPECIMEN_DEFAULT,
  type FontMeta,
} from "@/lib/fonts"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

const MAX = 4

function idsFromUrl(): string[] {
  if (typeof window === "undefined") return []
  const raw = new URLSearchParams(window.location.search).get("fonts") ?? ""
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter((id) => fontsById.has(id))
    .slice(0, MAX)
}

function CompareColumn({
  font,
  text,
  size,
}: {
  font: FontMeta
  text: string
  size: number
}) {
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let active = true
    ensureFont(font, font.variable ? { variable: true } : { weight: 400 })
      .then(() => active && setLoaded(true))
      .catch(() => active && setLoaded(true))
    return () => {
      active = false
    }
  }, [font])

  return (
    <div className="min-w-0 rounded-md border p-4">
      <a
        href={`/fonts/${font.id}`}
        className="text-sm font-medium underline-offset-4 hover:underline"
      >
        {font.family}
      </a>
      <p className="mb-3 text-xs text-muted-foreground">
        {font.category} · {font.weights.length} weights ·{" "}
        {font.variable ? "variable" : "static"}
      </p>
      <p
        className="break-words whitespace-pre-wrap"
        style={{
          fontFamily: loaded ? familyCss(font) : undefined,
          fontSize: `${size}px`,
          lineHeight: 1.35,
        }}
      >
        {text || SPECIMEN_DEFAULT}
      </p>
    </div>
  )
}

export function CompareBoard() {
  const [ids, setIds] = useState<string[]>(["inter", "playfair-display"])
  const [query, setQuery] = useState("")
  const [text, setText] = useState("")
  const [size, setSize] = useState(36)

  useEffect(() => {
    // Hydrate from URL after mount (server render has no location).
    const fromUrl = idsFromUrl()
    // oxlint-disable-next-line react/set-state-in-effect
    if (fromUrl.length) setIds(fromUrl)
  }, [])

  const syncUrl = useCallback((next: string[]) => {
    const params = new URLSearchParams(window.location.search)
    params.set("fonts", next.join(","))
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?${params.toString()}`
    )
  }, [])

  const suggestions = useMemo(() => {
    if (!query.trim()) return []
    return fonts
      .filter((f) => matchesQuery(f, query) && !ids.includes(f.id))
      .slice(0, 8)
  }, [query, ids])

  const add = (id: string) => {
    if (ids.includes(id) || ids.length >= MAX) return
    const next = [...ids, id]
    setIds(next)
    syncUrl(next)
    setQuery("")
  }

  const remove = (id: string) => {
    const next = ids.filter((x) => x !== id)
    setIds(next)
    syncUrl(next)
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success("Compare link copied")
    } catch {
      toast.error("Copy failed")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-[1fr_12rem_auto]">
        <label className="flex flex-col gap-2 text-sm font-medium">
          Add a family (max {MAX})
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a family or designer name"
            className="rounded-md border bg-transparent px-3 py-2 text-sm font-normal"
          />
          {suggestions.length > 0 && (
            <span className="flex flex-wrap gap-1.5">
              {suggestions.map((f) => (
                <Button
                  key={f.id}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => add(f.id)}
                >
                  {f.family}
                </Button>
              ))}
            </span>
          )}
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium">
          Size{" "}
          <span className="text-muted-foreground tabular-nums">{size}px</span>
          <Slider
            min={16}
            max={96}
            step={1}
            value={[size]}
            onValueChange={(v) => setSize(Array.isArray(v) ? v[0] : v)}
            aria-label="Compare preview size"
          />
        </label>
        <Button
          type="button"
          variant="outline"
          onClick={copyLink}
          className="self-end"
        >
          Copy compare link
        </Button>
      </div>

      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={SPECIMEN_DEFAULT}
        aria-label="Compare preview text"
        rows={2}
        className="resize-y text-sm leading-relaxed"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {ids.map((id) => {
          const font = fontsById.get(id)
          if (!font) return null
          return (
            <div key={id} className="relative">
              <CompareColumn font={font} text={text} size={size} />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => remove(id)}
                aria-label={`Remove ${font.family} from compare`}
                className="absolute top-2 right-2"
              >
                <X />
              </Button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
