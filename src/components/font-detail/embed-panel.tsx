import { useEffect, useMemo, useState } from "react"
import {
  AtSign,
  Braces,
  Check,
  CodeXml,
  Copy,
  Download,
  FileCode2,
  Link2,
  Package,
  Plug,
  Variable,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  cssVariableSnippet,
  downloadFiles,
  embedCssUrl,
  fallbackStack,
  fontCssImportSnippet,
  fontFaceSnippet,
  npmInstallSnippet,
  preloadSnippet,
  tailwindSnippet,
  EMBED_API_HOST,
  EMBED_CDN_HOST,
  type FontMeta,
} from "@/lib/fonts"
import { downloadFontZip, fetchFileSizeKb } from "@/lib/download"
import { cn } from "@/lib/utils"

interface Props {
  font: FontMeta
}

export default function EmbedPanel({ font }: Props) {
  const [copied, setCopied] = useState<string | null>(null)
  const [active, setActive] = useState("embed-link")
  const [busy, setBusy] = useState(false)
  const [subsetText, setSubsetText] = useState("")
  const [sizeKb, setSizeKb] = useState<number | null>(null)
  const [chosen, setChosen] = useState<number[]>(() =>
    [400, 500, 700].filter((w) => font.weights.includes(w)).length
      ? [400, 500, 700].filter((w) => font.weights.includes(w))
      : font.weights.slice(0, 1)
  )

  const wghtAxis = font.variable ? font.axes?.wght : undefined
  const firstUrl = downloadFiles(font, font.variable ? undefined : chosen)[0]

  useEffect(() => {
    if (!firstUrl) return
    let alive = true
    void fetchFileSizeKb(firstUrl).then((kb) => {
      if (alive) setSizeKb(kb)
    })
    return () => {
      alive = false
    }
  }, [firstUrl])

  const cssUrl = useMemo(
    () =>
      embedCssUrl([
        wghtAxis
          ? {
              family: font.family,
              range: [wghtAxis.min, wghtAxis.max],
              text: subsetText,
            }
          : {
              family: font.family,
              weights: chosen.length ? chosen : undefined,
              text: subsetText,
            },
      ]),
    [font, wghtAxis, chosen, subsetText]
  )

  const sections = [
    {
      id: "embed-link",
      label: "<link>",
      icon: Link2,
      snippet: [
        `<link rel="preconnect" href="${EMBED_API_HOST}" />`,
        `<link rel="preconnect" href="${EMBED_CDN_HOST}" crossorigin />`,
        `<link href="${cssUrl}" rel="stylesheet" />`,
      ].join("\n"),
    },
    {
      id: "embed-import",
      label: "@import",
      icon: AtSign,
      snippet: `@import url("${cssUrl}");`,
    },
    {
      id: "embed-css",
      label: "CSS",
      icon: Braces,
      snippet: `font-family: '${font.family}', ${fallbackStack(font.category)};`,
    },
    {
      id: "embed-npm",
      label: "npm install",
      icon: Package,
      snippet: `${npmInstallSnippet([font])}\n${fontCssImportSnippet(font)}`,
    },
    {
      id: "embed-fontface",
      label: "@font-face",
      icon: FileCode2,
      snippet: fontFaceSnippet(font, chosen),
    },
    {
      id: "embed-vars",
      label: "CSS variables",
      icon: Variable,
      snippet: `${cssVariableSnippet([font])}\n\n${tailwindSnippet([font])}`,
    },
    {
      id: "embed-preload",
      label: "Preload",
      icon: Plug,
      snippet: preloadSnippet(font),
    },
  ]

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id)
        }
      },
      { rootMargin: "-25% 0px -65% 0px" }
    )
    for (const section of sections) {
      const el = document.getElementById(section.id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
    // Sections are stable per font page.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [font.id])

  const copy = async (section: (typeof sections)[number]) => {
    try {
      await navigator.clipboard.writeText(section.snippet)
      setCopied(section.id)
      toast.success("Copied to clipboard")
      setTimeout(() => setCopied(null), 2000)
    } catch {
      toast.error("Copy failed")
    }
  }

  async function handleDownload() {
    setBusy(true)
    try {
      await downloadFontZip(font, font.variable ? undefined : chosen)
      toast.success(`Downloaded ${font.family}`)
    } catch {
      toast.error("Download failed")
    } finally {
      setBusy(false)
    }
  }

  const scrollTo = (id: string) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
  }

  const toggleWeight = (w: number) =>
    setChosen((prev) =>
      prev.includes(w)
        ? prev.filter((x) => x !== w)
        : [...prev, w].sort((a, b) => a - b)
    )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-4">
        {!font.variable && font.weights.length > 1 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Weights</legend>
            <div className="flex flex-wrap gap-1.5">
              {font.weights.map((w) => (
                <Button
                  key={w}
                  type="button"
                  size="sm"
                  variant={chosen.includes(w) ? "default" : "outline"}
                  aria-pressed={chosen.includes(w)}
                  onClick={() => toggleWeight(w)}
                >
                  {w}
                </Button>
              ))}
            </div>
          </fieldset>
        )}
        <label className="flex min-w-52 flex-1 flex-col gap-2 text-sm font-medium">
          Subset text
          <input
            value={subsetText}
            onChange={(e) => setSubsetText(e.target.value)}
            placeholder="Limit the CSS file to these characters"
            className="rounded-md border bg-transparent px-3 py-2 text-sm font-normal"
          />
        </label>
        <div className="flex flex-col gap-2">
          <Button type="button" onClick={handleDownload} disabled={busy}>
            <Download data-icon="inline-start" />
            {busy ? "Preparing ZIP…" : `Download ${font.family}`}
          </Button>
          <p className="text-xs text-muted-foreground">
            WOFF2 files{sizeKb !== null ? ` · first file ${sizeKb} KB` : ""}
            {font.variable ? " · variable file with all axes" : ""}
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[12rem_1fr] md:gap-10">
        <aside
          className="flex [scrollbar-width:none] gap-1 self-start overflow-x-auto md:sticky md:top-28 md:flex-col md:gap-1 md:overflow-visible [&::-webkit-scrollbar]:hidden"
          aria-label="Embed sections"
        >
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => scrollTo(section.id)}
              aria-current={active === section.id}
              className={cn(
                "flex shrink-0 items-center gap-2 border-b-2 border-transparent py-1.5 pr-3 pl-3 text-left text-sm whitespace-nowrap transition-colors md:border-b-0 md:border-l-2 md:pr-2 md:pl-3",
                active === section.id
                  ? "border-primary font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <section.icon className="size-3.5" />
              {section.label}
            </button>
          ))}
        </aside>

        <div className="flex min-w-0 flex-col gap-6 md:gap-10">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-28">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-medium">
                <CodeXml className="size-4 text-muted-foreground" />
                {section.label}
              </h3>
              <div className="group relative">
                <pre className="overflow-x-auto rounded-md bg-muted p-3 pr-12 font-mono text-sm whitespace-pre sm:p-4">
                  <code>{section.snippet}</code>
                </pre>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => copy(section)}
                  aria-label="Copy snippet"
                  className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                >
                  {copied === section.id ? <Check /> : <Copy />}
                </Button>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
