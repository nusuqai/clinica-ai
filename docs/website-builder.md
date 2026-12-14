# Website builder

Each clinic gets its own landing page, assembled by a platform admin from
pre-built sections, a per-site design system and the clinic's own data. It
replaces the single shared landing page (`components/landing/clinic-landing.tsx`),
which stays in place for clinics that have not published a site yet.

## Decisions (agreed 2026-12-13)

| Topic            | Decision                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Who builds       | Platform admins only. Clinic owners get nothing in phase 1.                                                                                     |
| Phase 1 editor   | Basics only: template, theme, sections (order, hide, variant, content), SEO, preview, publish. Larger changes are made in code/seed on request. |
| Layout freedom   | Sections with variants, plus a fixed set of components inside each section. No free canvas.                                                     |
| Templates        | A template is a full starter site (theme + sections + copy). Switching template keeps content. 4 at launch: 2 for centers, 2 for solo doctors.  |
| Pages            | One landing page. Side pages (terms…) later.                                                                                                    |
| Booking + chat   | Required system blocks. They can be placed and themed, not removed.                                                                             |
| Patient area     | Moves to its own page, `/me`.                                                                                                                   |
| Clinic kinds     | One section library. Some sections are solo-only or center-only. Templates are tagged by kind.                                                  |
| New content      | Doctor photos, service images, FAQs, testimonials (typed by hand). No gallery yet. Entered by the platform admin.                               |
| Dynamic sections | "All active" by default, or hand-picked and ordered.                                                                                            |
| Prices           | One switch per site.                                                                                                                            |
| Fonts            | A short list of Arabic-capable font pairs, self-hosted.                                                                                         |
| Light/dark       | Fixed by the site's design system. No visitor toggle.                                                                                           |
| Languages        | Arabic, English, or both.                                                                                                                       |
| Unpublished      | Existing clinics keep the old landing until first publish. New clinics show an under-construction page with login and phone/WhatsApp.           |
| Preview          | In the editor, plus a private share link.                                                                                                       |
| Animations       | Presets per site (none / subtle / expressive) and per section.                                                                                  |
| Custom domains   | Later, when a clinic brings one.                                                                                                                |
| Credits          | No "Clinica" or "powered by" anywhere on a clinic site.                                                                                         |

## Data model

```
Clinic.legacyLanding   Boolean   true for clinics created before the builder
Doctor.photoUrl        String?
Service.imageUrl       String?

ClinicSite             one per clinic
  status               DRAFT | PUBLISHED
  templateKey
  draft                Json   SiteDocument being edited
  published            Json?  SiteDocument visitors see
  publishedAt
  previewToken         unique, used by the private preview link

ClinicSiteVersion      a snapshot per publish, for rollback
ClinicFaq              question / answer as localized Json, sortOrder, isActive
ClinicTestimonial      authorName, authorNote, quote (localized), rating?, sortOrder, isActive
SiteMedia              media library rows (url, path, width, height, alt)
```

Images go to the existing public `clinic-assets` bucket under `site/<clinicId>/`.

### SiteDocument (`lib/site/schema.ts`)

One versioned JSON document, validated with zod on every write and read:

```
{ v, templateKey,
  locales:  { default: "ar" | "en", enabled: ["ar"] | ["en"] | ["ar","en"] },
  theme:    { mode, colors{primary, accent, background, surface, ink, …}, fontPair, radius, density, buttonShape },
  brand:    { name?, tagline?, logoUrl? }          // overrides the clinic's own
  settings: { showPrices, motion },
  header:   { variant, cta },
  sections: [{ id, type, variant, hidden, reveal, props }],
  footer:   { variant, note },
  seo:      { title?, description?, ogImageUrl?, noindex? },
  dataText: { en?: { "service.<id>.name": "…" } }  // translations of clinic data for the second language
}
```

Every text field is `{ ar?, en? }`. Text may use `{clinic}`, `{doctor}`,
`{specialty}` and `{city}`, which are filled from clinic data at render time.

## Rendering

```
app/(root)/page.tsx  (clinic host) → components/site/clinic-home.tsx
  published site?      → <SiteRenderer doc=published />
  clinic.legacyLanding → <ClinicLanding />            (old page)
  otherwise            → <UnderConstruction />
app/(root)/en|ar/page.tsx                 second language, when enabled
app/site-preview/[token]/[locale]/page.tsx  draft, noindex, only on the clinic's own host
app/(root)/me/page.tsx                    patient's appointments, packages, history
```

- `lib/site/sections.ts`: the section catalog (type, variants, zod schema of
  its props, editor field list, which clinic kinds may use it). Pure data, so
  the editor can import it.
- `components/site/sections/*`: one server component per section type, one
  branch per variant. Client code only where there is interaction.
- `server/services/site-data.ts`: loads only the clinic data the document's
  sections need, then applies each section's source (`all` or `pick`).
- `lib/site/theme.ts`: turns the theme into CSS variables.

### Theme tokens

Sections use Tailwind semantic classes only (`bg-background`, `text-text`,
`text-heading`, `bg-surface`, `bg-primary`, `bg-accent`, `border-border`,
`text-muted-foreground`, `rounded-[var(--radius)]`). No raw hex.

The site theme sets the variables behind those classes on `<html>` (so dialogs
and the chat panel follow): `--brand-primary`, `--brand-accent`, `--canvas`,
`--ink`, `--surface`, `--heading` as `r g b`, and the shadcn variables
(`--foreground`, `--card`, `--muted`, `--border`, `--ring`, …) as `h s% l%`,
plus `--radius` and the two font variables. Colors the admin does not set are
derived, and text/background pairs are checked for 4.5:1 contrast.

### Languages

`/` serves the default language and `/en` or `/ar` the second one. The root
layout reads the request path and sets `<html lang dir>` to match. Booking,
sign-in and the chat assistant are Arabic-only for now and render inside an
Arabic block on English pages.

### Animations

A small client component marks elements as they enter the viewport; the motion
itself is CSS. Content is visible without JavaScript, and
`prefers-reduced-motion` turns movement off.

### SEO

Per-language title, description, canonical and `hreflang`; Open Graph image;
`sitemap.xml` and `robots.txt` per host; JSON-LD (`MedicalClinic` or
`Physician`, `FAQPage`); one `h1`; images with alt text and fixed dimensions.
Under-construction and preview pages are `noindex`.

### Page weight

A clinic website is sent whole in the first response and loads little script:

- `app/(root)` has no `loading.tsx`. A route-wide loading file would stream
  every clinic site in behind a skeleton and leave its content in hidden
  blocks until scripts run. The platform landing and the old clinic landing
  wrap themselves in `<Suspense>` with `LandingSkeleton` instead.
- The booking flow, the "who provides this service" picker, the package dialog
  and the chat bubble are fetched on demand (`components/site/booking-actions.tsx`,
  `booking-host.tsx`, `lazy-chat.tsx`): the flow when the visitor nears `#book`
  or presses a booking button, the dialogs on click, the chat once the page is
  idle.
- The old landing and the platform landing share the `/` route with clinic
  sites, so their interactive parts are imported through
  `components/landing/lazy.tsx` and `components/marketing/lazy.tsx`. Imported
  directly, they would be sent to every website visitor. Keep new client
  components of those pages behind these files.

Measured on a production build (InShape, 82 services): the home page needs
about 210 kB of script (gzip) instead of about 520 kB.

### Weekdays

The database stores weekdays as `SUN`…`SAT`; the site layer uses `SUNDAY`…
`SATURDAY` (`SiteDay` in `lib/site/text.ts`). `server/services/site-data.ts`
converts, and the type stops one being passed as the other.

## Editor (platform → clinic → "الموقع")

`app/platform/clinics/[id]/_components/site/`, platform admins only (every
action in `server/actions/site.ts` calls `requirePlatformAdmin`).

- `site-tab.tsx` loads the site, or shows `site-start.tsx` (template and
  language choice) when the clinic has none.
- `site-editor.tsx` is the workspace: a status bar (published or draft, save
  state, preview language and device, copy / open preview link, versions,
  publish) over a tools column and the preview. Every change is saved to the
  draft about a second after it is made and the preview frame reloads. Nothing
  reaches visitors until "نشر".
- `panel-sections.tsx`: the page as a list. Reorder, hide, delete and add
  sections; per section its variant, background tone, reveal, menu label and
  content. The content form is generated from the section's field list
  (`fields.tsx` renders each `FieldSpec` kind), so a new section type needs no
  editor code.
- `panel-design.tsx`: template switch (content is kept), colors with contrast
  warnings, font pair, corner radius, button shape, spacing, motion.
- `panel-content.tsx`: FAQs, testimonials, doctor photos, service images.
- `panel-settings.tsx`: languages, name and tagline, show prices, header and
  footer layout, SEO fields.
- `image-upload.ts`: images are resized in the browser to WebP (2000 px, under
  2 MB) and uploaded straight to Storage through a signed slot.

The preview frame is the private preview route on the clinic's own host, so it
is exactly what the published page will be.

Phase 2: translating clinic records from the editor (`dataText`), drag and
drop, clinic-owner access.

## Status (2026-12-14)

Built and checked locally on branch `feat/website-builder`, not committed.

- Migration `20261214000001_website_builder` is applied to the local database
  only. Dev and production are pending.
- Local sites: `inshape` (atelier, Arabic + English), `ahmedsaeed` (consultant),
  `demo` (directory), all published. Open `http://inshape.localhost:3000`, and
  the editor from the platform console → a clinic → "الموقع".
- Checked on a production build: no hydration errors on site, old landing and
  platform pages; booking, provider picker, publish, unpublish path, version
  restore, template switch, preview link, `/me`, under-construction,
  `robots.txt` and `sitemap.xml`.

Known limits:

- Booking, sign-in, the chat and `/me` are Arabic on every site language.
- Clinic records (service, doctor and branch names) have one language. The
  document can hold translations (`dataText`) but the editor has no screen for
  them yet.
- The booking block lists every doctor of a center, as the old landing does.
- `/profile` and the appointment pages still use the app's own look.
- JSON-LD writes the country as Egypt. Add a clinic country field before
  serving clinics elsewhere.
- In development the preview frame can log a hydration warning on some loads.
  It comes from the size of the development page and does not occur in a
  production build.
