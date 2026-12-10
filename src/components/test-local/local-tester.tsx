import { useEffect, useRef, useState } from "react"
import { Upload } from "lucide-react"
import { SPECIMEN_DEFAULT } from "@/lib/fonts"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE = [
  // oxlint-disable-next-line typescript/no-misused-spread -- code points intended
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789&@#%!?",
]

export function LocalTester() {
  const [family, setFamily] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [error, setError] = useState("")
  const [text, setText] = useState("")
  const [size, setSize] = useState(40)
  const [drag, setDrag] = useState(false)
  const urlRef = useRef<string | null>(null)

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    },
    []
  )

  const loadFile = async (file: File) => {
    setError("")
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    const url = URL.createObjectURL(file)
    urlRef.current = url
    const faceName = `LocalTest-${Date.now()}`
    try {
      const face = new FontFace(faceName, `url(${url})`)
      await face.load()
      document.fonts.add(face)
      setFamily(faceName)
      setName(file.name)
    } catch {
      setError(
        "Fontora could not load that file. Try a WOFF2, WOFF, TTF, or OTF file."
      )
      setFamily(null)
    }
  }

  const display = text.trim() ? text : SPECIMEN_DEFAULT

  return (
    <div className="flex flex-col gap-6">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          const file = e.dataTransfer.files?.[0]
          if (file) void loadFile(file)
        }}
        className={`flex flex-col items-center gap-3 rounded-md border border-dashed p-10 text-center ${drag ? "bg-accent" : ""}`}
      >
        <Upload className="size-6 text-muted-foreground" />
        <p className="text-sm">
          Drop a font file here, or pick a file from disk.
        </p>
        <label className="cursor-pointer">
          <span className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
            Choose font file
          </span>
          <input
            type="file"
            accept=".woff2,.woff,.ttf,.otf,font/*"
            className="sr-only"
            aria-label="Choose a local font file"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void loadFile(file)
            }}
          />
        </label>
        <p className="text-xs text-muted-foreground">
          The file stays on this device. Fontora sends no upload.
        </p>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {name && family && (
          <p className="text-sm text-muted-foreground">Loaded {name}</p>
        )}
      </div>

      {family && (
        <>
          <div className="grid gap-4 md:grid-cols-[1fr_14rem]">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={SPECIMEN_DEFAULT}
              aria-label="Local font preview text"
              rows={2}
              className="resize-y text-sm leading-relaxed"
            />
            <label className="flex flex-col gap-2 text-sm font-medium">
              Size{" "}
              <span className="text-muted-foreground tabular-nums">
                {size}px
              </span>
              <Slider
                min={12}
                max={120}
                step={1}
                value={[size]}
                onValueChange={(v) => setSize(Array.isArray(v) ? v[0] : v)}
                aria-label="Local preview size"
              />
            </label>
          </div>

          <div className="rounded-md border p-4 sm:p-6">
            <p
              className="break-words whitespace-pre-wrap"
              style={{
                fontFamily: family,
                fontSize: `${size}px`,
                lineHeight: 1.35,
              }}
            >
              {display}
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium">Glyph sample</h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
              {SAMPLE.map((g) => (
                <div
                  key={g}
                  className="flex size-11 items-center justify-center rounded-md border text-xl"
                  style={{ fontFamily: family }}
                >
                  {g}
                </div>
              ))}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => {
              setFamily(null)
              setName("")
            }}
          >
            Test a different file
          </Button>
        </>
      )}
    </div>
  )
}
