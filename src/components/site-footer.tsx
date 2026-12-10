import { FaGithub, FaInstagram, FaLinkedin } from "react-icons/fa6"

/**
 * Site footer. Socials: swap the hrefs here once the real handles exist.
 */
const SOCIALS = [
  {
    label: "GitHub",
    href: "https://github.com/KurutoDenzeru/fontora",
    Icon: FaGithub,
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/krtclcdy/",
    Icon: FaInstagram,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/kurtcalacday/",
    Icon: FaLinkedin,
  },
]

const LINK_COLUMNS: Array<{
  title: string
  links: Array<{ label: string; href: string }>
}> = [
  {
    title: "Catalog",
    links: [
      { label: "All families", href: "/" },
      { label: "Collections", href: "/collections/" },
      { label: "Categories", href: "/category/" },
      { label: "Scripts & languages", href: "/script/" },
      { label: "Variable fonts", href: "/variable/" },
      { label: "Trending", href: "/trending/" },
    ],
  },
  {
    title: "Tools",
    links: [
      { label: "Compare fonts", href: "/compare/" },
      { label: "Test a local font", href: "/test-local/" },
      { label: "Fonts in use", href: "/in-use/" },
      { label: "Guides", href: "/guides/" },
      { label: "Catalog API", href: "/api/fonts.json?limit=5" },
      { label: "RSS feed", href: "/feed.xml" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Fontsource CDN", href: "https://fontsource.org" },
      { label: "Coollabs Fonts", href: "https://api.fonts.coollabs.io" },
      { label: "Google Fonts", href: "https://fonts.google.com" },
      { label: "Open Font License", href: "https://openfontlicense.org" },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto w-full max-w-[1400px] px-4 md:px-6">
        <div className="grid gap-10 py-12 md:grid-cols-[1fr_auto_auto] md:gap-16">
          <div className="flex max-w-sm flex-col gap-4">
            <a
              href="/"
              className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
            >
              <img
                src="/brand-128.png"
                alt="Fontora"
                width={28}
                height={28}
                className="size-7 rounded-md object-contain"
                loading="lazy"
                decoding="async"
              />
              Fontora
            </a>
            <p className="text-sm leading-relaxed text-muted-foreground">
              A curated catalog of open-source type. Live specimens, variable
              playgrounds, and embed snippets for every family.
            </p>
            <div className="flex items-center gap-1">
              {SOCIALS.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          {LINK_COLUMNS.map((column) => (
            <nav
              key={column.title}
              aria-label={column.title}
              className="flex flex-col gap-3"
            >
              <h3 className="text-sm font-medium">{column.title}</h3>
              {column.links.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="w-fit text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          ))}
        </div>
        <div className="flex flex-col gap-2 border-t py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Fontora. KurutoDenzeru. All rights reserved.</span>
          <span className="max-w-[36ch] sm:max-w-none sm:text-right">
            Fonts served by the Fontsource CDN. Every family ships with its
            license.
          </span>
        </div>

        <div aria-hidden="true" className="overflow-hidden pb-2 select-none">
          <p className="text-center text-[16vw] leading-[0.85] font-semibold tracking-tighter text-foreground/5">
            Fontora
          </p>
        </div>
      </div>
    </footer>
  )
}
