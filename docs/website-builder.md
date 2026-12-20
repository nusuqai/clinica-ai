# Website builder

The single source of truth for this feature: what we agreed, where each idea came
from, what is built and what is next. **Update it with every piece of work**
(status table in section 6, and the log in section 9).

Branch: `feat/website-catalogue`. Started 2026-12-19.

---

## 1. Goal

Today every clinic gets the same website with two colors changed. The builder lets
each clinic have a website that is really its own: its own sections, order, pages,
colors and fonts.

Most sites will be assembled by AI from our components; a person can change
everything by hand for requests we did not expect. So every component is described
by plain data (typed options, defaults, descriptions), never by code.

## 2. Agreed rules

| Topic           | Decision                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------ |
| Order of work   | Components first (done, UI only). The logic phase is agreed in section 7: table design approved first, then code   |
| Where it lives  | Platform admin dashboard only (`/platform/website`)                                                                |
| Two ways in     | **المكونات**: open one component and test it. **مواقع كاملة**: a whole website with all its configuration          |
| Composition     | Pick components from the pool and order them freely. Also build a section from smaller pieces                      |
| Variants        | Really different layouts, not recolors. Few components, many variants through config                               |
| Who can use     | Any clinic, any component. No specialty tags                                                                       |
| Config          | Full freedom: text, images, order of parts, hide or show, colors, sizes, spacing                                   |
| Colors          | Ready palettes, custom palettes, gradients. No dark mode for now                                                   |
| Fonts           | Ready heading + text pairs                                                                                         |
| Language        | Arabic first (RTL), with English                                                                                   |
| Animation       | One level for the whole site: none, subtle, rich. Always respects `prefers-reduced-motion`                         |
| Data            | From the clinic's data, or written for that one section (section 3.1). A section with nothing to show hides itself |
| Reference sites | We take layout ideas and build our own versions. No copying of code, images or text                                |
| Out of bounds   | Branch `feat/website--builder` (earlier attempt) is not read or reused                                             |

## 3. How it fits together

```
Site
 ├─ theme        palette, fonts, animation level
 ├─ media        images and videos uploaded for this website only
 ├─ header, footer, floating, chat     shared by every page
 └─ pages[]      address, title, required or custom, bare (no header or footer)
     └─ sections[]   component + variant + only what differs from that variant
```

- **Component**: one kind of section (services, reviews, doctors…). There are 25
  (`components/website/registry.ts`). Something that looks like another component is a
  variant of it, never a component of its own.
- **Variant**: a shape of a component, chosen in one place only. Behind it is a design
  (code + options, `defineDesign`) and its starting options. An option that only sets
  the shape is marked `shape: true` and is not shown again among the options.
- **Custom section**: a section put together from pieces (heading, text, buttons,
  image, video, numbers, or any existing component).
- **Parts**: the pieces inside a section (badge, heading, text, buttons, rating…).
  Where a component lists its parts, each can be moved or hidden.
- **Link**: any button or link can go to a page, a section of a page, an external
  address, WhatsApp with a ready message, or a phone call.

### 3.1 Where the content comes from

Every design that shows clinic data lists it in `uses`, and the studio then offers:

- **بيانات العيادة**: follows the clinic's records (default).
- **محتوى خاص**: written for this section only. Starts as a copy of the clinic's
  records and is stored in the section (`own`). It does not change with the clinic.

The editor for each list is drawn from `lib/website/records.ts`. Booking is the one
exception: always the clinic's records, so nobody books something that does not exist.
Galleries, videos, steps, numbers, about and the moving strip hold their own content
always, because the clinic has no such records.

### 3.2 Sliders

All sliders use **Embla** (`components/website/carousel.tsx`): finger, mouse drag,
trackpad, arrows. On before/after cards, dragging on the image moves the comparison
line; swiping starts from the rest of the card.

Code: `lib/website/` (types, options, sample data), `components/website/` (the
components and their registry), `app/platform/website/` (the studio),
`app/(site-preview)/` (the preview frame).

## 4. Requested ideas (owner's list, 2026-12-19)

| #   | Request                                                                                                                            | Our reading                                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | Image galleries: trusted patients, cases, anything                                                                                 | Gallery with several layouts, categories and full-screen view                 |
| 2   | Create pages; buttons and links go to a section or a page, internal or external                                                    | Pages in the site builder + one link picker used everywhere                   |
| 3   | More before/after variants, with WhatsApp buttons: "I want this result", "ask about this case"                                     | Cases component; the WhatsApp message names the case                          |
| 4   | Hero with info + before/after slider. Hero with background video, few components and many variants                                 | Two heroes driven by config                                                   |
| 5   | Statistics with counting animation, alone or inside a hero                                                                         | Numbers component + numbers as a hero part                                    |
| 6   | Assessments like Shiny White that suggest the service, the doctor and the nearest date                                             | Quiz with editable questions; each answer points to services                  |
| 7   | Animated review sliders; show where a review came from (Google, patient, Instagram, Facebook…)                                     | Reviews slider with a source on every review                                  |
| 8   | Sections made from existing components plus buttons and links, not only ready ones                                                 | Custom section                                                                |
| 9   | Images and videos: upload, or choose from images already uploaded for the website                                                  | Website media library, separate from patient files                            |
| 10  | FAQs, general or for one service                                                                                                   | Questions belong to the clinic or to a service; the section chooses           |
| 11  | Services on a diagram (teeth chart, body, face): set points or areas and attach services. More ways to show all or chosen services | Diagram component with a point editor; services showcase (slider, read more…) |
| 12  | Pages that always exist (services, doctors…) plus pages created in the builder. Opinion wanted                                     | Section 5                                                                     |
| 13  | More steppers for different content: booking steps, our story, how we built the clinic                                             | One steps component, several layouts                                          |
| 14  | Ideas from RICCI: hero, reels slider, specialties slider                                                                           | See 4.1                                                                       |
| 15  | Heroes of تجميل 6 and 7, hero and about of جراحة 3, hero of أطفال 2                                                                | FAY, Dr. Wafaa Awad, Dr. Morice Fekry, Extra Care Mivida. See 4.1             |
| ★   | Every section dynamic: new variants by changing order or colors, or hiding anything                                                | Parts list + section colors + variants                                        |

Later requests:

| #   | Idea (2026-12-20)                                                                       |
| --- | --------------------------------------------------------------------------------------- |
| 16  | Floating buttons (WhatsApp, call, Facebook, Instagram…), and choosing which to add      |
| 17  | Every section that shows data can also hold static content                              |
| 18  | Variants shown once, not as chips and again as a dropdown                               |
| 19  | Fewer components, more variants inside each                                             |
| 20  | Screens for login, chat bubble and booking                                              |
| 21  | Every component can manage its content                                                  |
| 22  | Required pages are only those every website has                                         |
| 23  | Sliders can be swiped, with a known package                                             |
| 24  | Different headers instead of the centred logo                                           |
| 25  | The clinic landing page's card deck as a slider variant                                 |
| 26  | One component for any data, with images and many variants, instead of one for insurance |
| 27  | Title alignment: start, middle or end of the line                                       |

### 4.1 What we saw on the reference sites

Opened in a real browser on 2026-12-19.

| Site                            | What it does well                                                                                                                                                                                                                                   | Where it goes                            |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| **RICCI** (تجميل 1)             | Hero: arch-shaped photo, small round photos, floating facts, a round seal, rating under the buttons                                                                                                                                                 | Composed hero, "arch"                    |
|                                 | Specialties: five tall photos side by side; the one under the pointer opens wide, the others show a vertical name                                                                                                                                   | Expanding panels                         |
|                                 | Reels: four phone-shaped videos fanned like cards, "View Reel", follow button                                                                                                                                                                       | Reels, "fan"                             |
|                                 | Services: category tabs with counts, photo tiles, faded last row with "show all 12". Numbers count up                                                                                                                                               | Services showcase, numbers               |
| **Shiny White** (أسنان 7)       | Hero: text beside a card with a before/after handle and arrows between cases, numbers strip overlapping the edge                                                                                                                                    | Hero with cases                          |
|                                 | Quiz: first question sits on the home page; six questions, progress bar, back button, live result panel with the suggested package, the reasons ("because you chose…") and an estimate. Says clearly it is not a diagnosis. The rules are published | Assessment                               |
|                                 | Google rating with the count of each branch, then a review slider                                                                                                                                                                                   | Reviews slider                           |
| **FAY** (تجميل 6)               | Hero: large quiet heading, a video bleeding off the edge, a second photo with one round corner, a solid circle button where they meet                                                                                                               | Composed hero, "offset"                  |
| **Dr. Wafaa Awad** (تجميل 7)    | Hero: calm half for words, the other half one photo to the very edge, full height                                                                                                                                                                   | Composed hero, "half"                    |
|                                 | Treatment sliders with arrows, one per body area                                                                                                                                                                                                    | Services showcase, slider                |
| **Dr. Morice Fekry** (جراحة 3)  | Hero: the doctor standing large over a dark photo, name card, then a moving strip of memberships                                                                                                                                                    | Composed hero, "portrait" + moving strip |
|                                 | About: portrait on a gold arch, list of credentials, four numbers, one button                                                                                                                                                                       | About section                            |
| **Extra Care Mivida** (أطفال 2) | Hero: short text beside a tall rounded photo with the branch name on it, small fact chips under the buttons                                                                                                                                         | Composed hero, "card"                    |
| **Cosmo Dental** (أسنان 1)      | Moving wall of trusted patients' photos. Cases filtered by treatment with buttons under them. Numbers inside the hero                                                                                                                               | Gallery, cases                           |
| **Samy Fertility** (خصوبة 2)    | Journey in three stages (tabs), each with its steps and photo. Photo and color tiles mixed with numbers                                                                                                                                             | Steps "stages", numbers "tiles"          |
| **Sayyad Eye** (عيون 2)         | Moving strip of clinic photos under the hero. Reviews tagged with the treatment                                                                                                                                                                     | Gallery strip, reviews                   |
| **101 Clinics** (مركز 3)        | Hero with a silent background video of the lobby                                                                                                                                                                                                    | Video hero                               |
| **ZAT** (تجميل 4)               | Reels and posts in a row with a label for each type                                                                                                                                                                                                 | Reels                                    |

None of these sites has an interactive teeth, face or body diagram, so that one is our own design.

## 5. Required and custom pages

Decided 2026-12-20: required pages are only the ones the system itself needs. They
cannot be deleted or moved, but their design is free.

| Required page    | Address            |
| ---------------- | ------------------ |
| الرئيسية         | `/`                |
| حجز موعد         | `/book`            |
| تسجيل الدخول     | `/login`           |
| حساب جديد        | `/register`        |
| كود التأكيد      | `/verify-otp`      |
| نسيت كلمة المرور | `/forgot-password` |
| كلمة مرور جديدة  | `/reset-password`  |

- The account addresses are the ones the app already uses. These pages have no header or
  footer by default (a switch in the page settings) and are not in the menu.
- The form itself cannot be hidden or removed from its page; anything can be added around it.
- `/book` exists on every site (agreed 2026-12-20). A setting in the platform dashboard
  chooses what booking buttons do: open this page, or open booking as a popup.
- `/account` joins the list in the logic phase: the patient's appointments and packages,
  which are on the old landing page today.
- Services, doctors and contact are now ordinary pages. The samples have them; any site
  can delete them.
- Custom pages (about us, an offer, a campaign, one specialty) are free: any name,
  address and sections; they can be copied or deleted.
- **Details pages** (one service, one doctor) should be a single design filled with
  each record, not a page built by hand for every service. They come with the logic
  phase because they need real records.
- Booking and account screens follow the steps of the real ones (`book-appointment-modal.tsx`,
  `app/(auth)`), so connecting them later does not change the design.

## 6. Status

Legend: ✅ built (UI only, awaiting review) · ⬜ not started

| #      | Request                      | Built                                                                                                                                                | State |
| ------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1      | Image galleries              | `gallery`: mosaic, grid, trusted strip, circles, slider, two strips                                                                                  | ✅    |
| 2      | Pages and links              | Site builder: add, copy, rename, move, delete pages. One link picker everywhere                                                                      | ✅    |
| 3      | Before/after + WhatsApp      | `results`: slider, one large case, grid, story, compare one or all                                                                                   | ✅    |
| 4      | Heroes: cases and video      | `hero` (16 variants), among them wide, tall, dark (cases) and full, center, panel, strip (video)                                                     | ✅    |
| 5      | Counting numbers             | `numbers`: row, cards, photo tiles, rings, one giant, facts. Also a part of some heroes                                                              | ✅    |
| 6      | Assessment                   | `quiz`: beside answers, one large question, chat                                                                                                     | ✅    |
| 7      | Reviews slider + source      | `reviews`: cards, centered, two streams, deck, single, wall                                                                                          | ✅    |
| 8      | Build your own section       | `custom`: 7 pieces plus any ready component, in one to three columns                                                                                 | ✅    |
| 9      | Media                        | Library dialog: upload, choose an uploaded file, or paste an address                                                                                 | ✅    |
| 10     | FAQs                         | `faq`: side, stacked, all by topic, one service                                                                                                      | ✅    |
| 11     | Services on a diagram + more | `services` (14 variants): cards, slider, menu, specialties, teeth, face, body…                                                                       | ✅    |
| 12, 22 | Required and custom pages    | Section 5                                                                                                                                            | ✅    |
| 13     | Steps                        | `steps`: story by year, side line, stages, slider, color blocks, short steps                                                                         | ✅    |
| 14, 15 | RICCI and the chosen heroes  | Variants of `hero`, `reels`, `services`, `about`, `ticker`                                                                                           | ✅    |
| ★      | Dynamic sections             | Parts order and hiding, section color, background, hide or move any section                                                                          | ✅    |
| 16     | Floating contact buttons     | `floating`: stack, menu, WhatsApp with a greeting, side strip, bottom bar                                                                            | ✅    |
| 17, 21 | Static content               | Section 3.1                                                                                                                                          | ✅    |
| 18, 19 | One picker, fewer components | Section 3. 25 components                                                                                                                             | ✅    |
| 20     | Login, chat, booking         | `account` (5 screens × 3 variants), `chat` (3), `booking` (3). Screens only: nothing is sent or checked                                              | ✅    |
| 23     | Swiping                      | Section 3.2                                                                                                                                          | ✅    |
| 24     | Headers                      | `header`: `sign` (logo on a hanging sign), `full-menu` (full-screen menu)                                                                            | ✅    |
| 25     | Card deck                    | `deck` variant of doctors, services, packages, offers, results, reviews, gallery, reels and data. The steps slider has none: steps are read in order | ✅    |
| 26     | General data                 | `data`: 10 variants. Rows are typed in the section: image, title, text, note, link                                                                   | ✅    |
| 27     | Alignment                    | `components/website/align.ts`, used by every section title, the custom section's pieces and the invitation footer                                    | ✅    |

Rules worth knowing:

- Choosing a variant keeps any text the person wrote and changes everything else.
- A link to a section that is not on the open page goes to the page that has it
  (`ANCHOR_PAGE` in `lib/website/links.ts`). The public site must do the same.
- Changing a page's address updates every link that points at it.
- Floating buttons take the number, address and map from the clinic's data; a button can
  have its own instead. One with no address is not shown to visitors. The list of
  channels is `lib/website/channels.ts`; a new app is one entry there plus an icon.
- On phones a floating bar replaces the header's bottom bar, and floating buttons stand
  above it, so they never cover each other.
- All sample numbers, reviews, cases and doctors are invented. The two sample videos
  were made from the landing page photos.

## 7. Logic phase

Nothing here is built yet. The table design (7.3) waits for approval.

### 7.1 Decisions (owner, 2026-12-20)

| Topic                               | Decision                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Who edits                           | Platform team now; permissions ready for clinics later                                                        |
| Existing clinics                    | Keep the old landing page until their new site is published. The old page is deleted only when the owner asks |
| Component updates                   | Rules in 7.2                                                                                                  |
| Address                             | The subdomain, until the clinic gives us its own domain                                                       |
| Language                            | Arabic at launch, English later                                                                               |
| Doctor and service photos           | On the doctor and service records                                                                             |
| Reviews, cases, questions           | Clinic tables, usable in any section                                                                          |
| Patient consent                     | The clinic is responsible. The system has no check                                                            |
| Videos                              | Both: upload a short one, or paste a link                                                                     |
| Booking                             | Needs a patient account: choose a time, then sign in or register                                              |
| Patient's appointments and packages | A required page, `/account`                                                                                   |
| `/book`                             | Both page and popup, chosen per site in the platform dashboard                                                |
| Quiz answers                        | Postponed (section 8). Nothing is stored or sent until it is decided                                          |

### 7.2 Saving and updating

- The design of a site is JSON, checked on the server against the component registry.
  Clinic records are never copied into it, except a section's own content (`own`).
- The JSON has a `schemaVersion`. A new option needs nothing (old sites use its default);
  a renamed or restructured one needs a small tested upgrade function.
- Publishing saves the full options of every section, so changing a default later does not
  change live sites.
- A fix or small polish reaches every site. A big change to the look is a new variant.
- A component or variant is retired, not removed: hidden from the picker, still drawn.
  Its code is deleted only when no site uses it. A check fails the build otherwise.

### 7.3 Proposed tables

| Table               | Holds                                                                                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `websites`          | One per clinic: draft JSON, `schemaVersion`, draft revision (so two editors do not overwrite each other), the published version, live or not, secret preview key |
| `website_versions`  | Every published copy, never edited: number, JSON, who, when. Restoring copies one back to the draft                                                              |
| `website_media`     | Images and videos of the website: uploaded file or link, size, dimensions, description                                                                           |
| `website_redirects` | Old address to new address, when a page, service or doctor is renamed                                                                                            |
| `clinic_domains`    | A clinic's own domains: name, verified or not, which is the main one                                                                                             |
| `clinic_reviews`    | Author, text, stars, source, link, photo; optional service and doctor                                                                                            |
| `clinic_ratings`    | The public average per source (Google 4.8 from 320), typed by hand                                                                                               |
| `clinic_cases`      | Before and after photos, title, note; optional service and doctor                                                                                                |
| `clinic_faqs`       | Question and answer; optional service                                                                                                                            |

| Existing table       | New optional columns                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `clinics`            | `tagline`, `email`                                                                                                                                                         |
| `doctors`            | `photoUrl`, `slug`                                                                                                                                                         |
| `services`           | `imageUrl`, `details` (the long text), `slug`                                                                                                                              |
| `specialties`        | `description`, `imageUrl`, `icon`, `concerns`, `slug`                                                                                                                      |
| `catalog_categories` | `specialtyId`: the components group services by specialty, but the database groups them by category. This links the two; a category with no link is shown as its own group |

Every new table has `clinicId` (or belongs to a website that has it) and row-level
security on, like the other recent tables. Only public fields reach the site:
`agentNotes` never does. Migrations run on the local database only until the owner asks.

### 7.4 SEO

- Title, description and share image for every page: written automatically, editable.
- `/services/[slug]` and `/doctors/[slug]`: one design filled from each record.
- Per clinic: sitemap, robots, canonical address, structured data (clinic, doctors, FAQs).
- Cached pages that load only the components they use.

## 8. Open questions

1. **Quiz answers (postponed by the owner, 2026-12-20).** They are health information. Either
   do not store them, and send them only if the patient taps WhatsApp, or save them as
   leads for the clinic. Build nothing for this until it is answered.
2. When does AI assemble sites: after saving, publishing and real data work, or alongside?
3. Is the logic phase delivered in steps to review, or all together?

## 9. Work log

| Date       | Work                                                                                                                                                                                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-19 | Reference sites collected and sorted. Approach agreed                                                                                                                                                                                                                |
| 2026-12-19 | Catalogue, 4 headers, 4 footers, colors, fonts (commit `7127df0`)                                                                                                                                                                                                    |
| 2026-12-19 | 21 sections from our own ideas and 4 sample sites                                                                                                                                                                                                                    |
| 2026-12-19 | Owner's 15 ideas received, reference sites studied in the browser, this document written                                                                                                                                                                             |
| 2026-12-19 | The 15 requests: 17 new components with named variants, media library, link picker, quiz, diagram and section editors, site builder with pages. Samples are now multi-page                                                                                           |
| 2026-12-20 | Floating contact buttons: 5 variants, 12 kinds of button, shared by all pages of a site                                                                                                                                                                              |
| 2026-12-20 | Owner's 7 comments: components merged into 25 with variants, one variant picker, own content per section, account, booking and chat screens, new required pages, Embla sliders                                                                                       |
| 2026-12-20 | Chat window larger by default (480 × 720), with three sizes to choose from                                                                                                                                                                                           |
| 2026-12-20 | Centred-logo headers replaced by two others: a hanging sign and a full-screen menu. The card deck of the clinic landing page added as the `deck` variant of doctors, services, packages, offers, results, reviews, gallery and reels (`components/website/deck.tsx`) |
| 2026-12-20 | `data` component (10 variants) replaces `insurance`, and the `insurers` list is gone from the clinic data. Titles can sit at the end of the line                                                                                                                     |
| 2026-12-20 | Logic phase: 13 questions answered (one postponed), tables proposed, waiting for approval. No code yet                                                                                                                                                               |
