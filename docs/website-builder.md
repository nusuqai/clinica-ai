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
| حسابي            | `/account`         |
| تفاصيل الخدمة    | `/services/*`      |
| تفاصيل الطبيب    | `/doctors/*`       |

- The account addresses are the ones the app already uses. These pages have no header or
  footer by default (a switch in the page settings) and are not in the menu.
- The form itself cannot be hidden or removed from its page; anything can be added around it.
- `/book` exists on every site (agreed 2026-12-20). A setting in the platform dashboard
  chooses what booking buttons do: open this page, or open booking as a popup.
- `/account` shows the signed-in patient their coming and past visits, treatment records and
  packages. Visitors go to `/login`, the clinic's team goes to its dashboard.
- An app update that adds a required page reaches sites published before it.
- Services, doctors and contact are now ordinary pages. The samples have them; any site
  can delete them.
- Custom pages (about us, an offer, a campaign, one specialty) are free: any name,
  address and sections; they can be copied or deleted.
- **Details pages** (one service, one doctor) are a single design filled with each record.
- Booking and account screens use the same server actions as the standard ones.

## 6. Status

### 6.1 Components

Legend: ✅ built · ⬜ not started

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
| 20     | Login, chat, booking         | `account` (5 screens × 3 variants), `chat` (3), `booking` (3). Connected to the real system (section 7.5)                                            | ✅    |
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

### 6.2 Logic phase: done

Built and tested on the local database only, 2026-12-20. Not pushed, not deployed.

| Part                | What works                                                                                                                                           | Commit    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1. Save and publish | One site per clinic, saved as you work, two editors cannot overwrite each other, publish, unpublish, versions and restore, secret preview link       | `4a52c27` |
| 2. Data and media   | Screens for reviews, cases, questions, photos and texts of doctors, services and specialties; uploads to the `website-media` bucket; links to videos | `a9b7a3e` |
| 3. Public site, SEO | The clinic's subdomain shows its published site; a page for each service and doctor; section 7.4                                                     | `729c8fc` |
| 4. Patient features | Booking as a page or a window, sign-in screens, `/account`, the clinic's assistant in the chat (section 7.5)                                         | `b4f3772` |

### 6.3 Not done

| What                                     | Why                                                                              |
| ---------------------------------------- | -------------------------------------------------------------------------------- |
| Production database, push and deployment | Only when the owner asks. One migration: `20261220000001_clinic_websites`        |
| A clinic's own domain                    | The table `clinic_domains` is there, nothing uses it yet                         |
| Quiz answers                             | Postponed, section 8                                                             |
| "Generate with AI" button                | Next phase. The issue is written in section 10, GitHub sign-in was not available |
| English sites                            | Later. The studio shows English, public sites are Arabic only                    |
| Clinics editing their own site           | Later. The platform team edits now                                               |
| Deleting the old landing page            | When the owner asks, after the new sites are published                           |
| `/profile` and one appointment's page    | They keep the standard look, with links back to the website                      |

### 6.4 Before publishing a real clinic

- **Read every text.** A new site starts with sample sentences, and some are claims that may
  be false for this clinic: years of experience, installments without interest, refunds,
  sterilization steps, parking, "the assistant replies at any time".
- Replace the sample photos. Reviews, cases and questions come from the clinic's own tables.
- A booking alerts the clinic's team. **The patient gets no WhatsApp message**, so no text
  may promise one unless the clinic has set up reminders.

### 6.5 After deployment: what cannot be tested locally

- [ ] Open `/sitemap.xml` and `/robots.txt` on a real clinic address: the links must be `https`.
- [ ] Google Search Console: add the domain, send the sitemap, ask for the home page to be indexed.
- [ ] [Rich Results Test](https://search.google.com/test/rich-results) for the home page, a doctor and a service.
- [ ] Send a link on WhatsApp and Facebook, and check the title and the picture.
- [ ] [PageSpeed Insights](https://pagespeed.web.dev) on a phone, with the clinic's real photos.
- [ ] Register a real account with a real email, and reset a password.
- [ ] One real question to the assistant, and one voice message from a signed-in patient.

## 7. Logic phase

Built. Section 6.2 says where, section 6.3 what is left.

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

### 7.3 Tables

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
| `specialties`        | `description`, `imageUrl`, `icon`, `concerns`                                                                                                                              |
| `catalog_categories` | `specialtyId`: the components group services by specialty, but the database groups them by category. This links the two; a category with no link is shown as its own group |

Every new table has `clinicId` (or belongs to a website that has it) and row-level
security on, like the other recent tables. Only public fields reach the site:
`agentNotes` never does. Migrations run on the local database only until the owner asks.
Specialties have no `slug`: there is no page for one specialty by itself.

### 7.4 SEO

- Title, description and share image for every page: written automatically, editable.
- `/services/[slug]` and `/doctors/[slug]`: one design filled from each record.
- Per clinic: sitemap, robots, canonical address, structured data (clinic, doctors, FAQs).
- Cached pages that load only the components they use.
- Sign-in screens, `/account` and previews are hidden from search engines on purpose.
- Lighthouse on a local production build, sample photos, 2026-12-20:

| Page        | Speed, phone | Speed, desktop | Accessibility | SEO                   |
| ----------- | ------------ | -------------- | ------------- | --------------------- |
| `/`         | 98           | 100            | 97            | 100                   |
| `/services` | 99           | 100            | 95            | 100                   |
| `/book`     | 98           | 100            | 95            | 100                   |
| `/login`    | 85           | 100            | 100           | 66 (hidden by design) |

### 7.5 Patient features

- **Booking.** Doctor, service, time, confirm. It uses the system's own rules: exact times, queue
  numbers, order of arrival, or a day only. It shows the real price with offers, lets the
  patient pay from a package, and asks the clinic's required questions on a first booking.
- Someone not signed in chooses first. The choice is kept while they sign in or register,
  then the booking opens where it stopped. If the time was taken meanwhile, it says so.
- **Page or window:** page settings of `/book` in the site editor. `/book` stays a page either way.
- **Sign-in screens** are drawn in the clinic's design when it has a published site. Other
  clinics, the root domain and staff invitations (`/set-password`) keep the standard screens.
- **Chat** is the clinic's existing assistant (`hooks/use-assistant-chat.ts` is shared with the
  old bubble). Visitors can write, signed-in patients can also record. The team does not see
  it. If a person has to answer, the chat stays silent until they do, as on WhatsApp.
- In the studio the same components show samples and send nothing: `useSite().live` is null.

## 8. Open questions

1. **Quiz answers (postponed by the owner, 2026-12-20).** They are health information. Either
   do not store them, and send them only if the patient taps WhatsApp, or save them as
   leads for the clinic. Build nothing for this until it is answered.

Answered 2026-12-20: the owner builds the sites with Claude himself, and an AI button comes in
the next phase (section 10). The logic phase was delivered all together.

## 9. Work log

| Date       | Work                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-19 | Reference sites collected and sorted. Approach agreed                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-12-19 | Catalogue, 4 headers, 4 footers, colors, fonts (commit `7127df0`)                                                                                                                                                                                                                                                                                                                                                            |
| 2026-12-19 | 21 sections from our own ideas and 4 sample sites                                                                                                                                                                                                                                                                                                                                                                            |
| 2026-12-19 | Owner's 15 ideas received, reference sites studied in the browser, this document written                                                                                                                                                                                                                                                                                                                                     |
| 2026-12-19 | The 15 requests: 17 new components with named variants, media library, link picker, quiz, diagram and section editors, site builder with pages. Samples are now multi-page                                                                                                                                                                                                                                                   |
| 2026-12-20 | Floating contact buttons: 5 variants, 12 kinds of button, shared by all pages of a site                                                                                                                                                                                                                                                                                                                                      |
| 2026-12-20 | Owner's 7 comments: components merged into 25 with variants, one variant picker, own content per section, account, booking and chat screens, new required pages, Embla sliders                                                                                                                                                                                                                                               |
| 2026-12-20 | Chat window larger by default (480 × 720), with three sizes to choose from                                                                                                                                                                                                                                                                                                                                                   |
| 2026-12-20 | Centred-logo headers replaced by two others: a hanging sign and a full-screen menu. The card deck of the clinic landing page added as the `deck` variant of doctors, services, packages, offers, results, reviews, gallery and reels (`components/website/deck.tsx`)                                                                                                                                                         |
| 2026-12-20 | `data` component (10 variants) replaces `insurance`, and the `insurers` list is gone from the clinic data. Titles can sit at the end of the line                                                                                                                                                                                                                                                                             |
| 2026-12-20 | Logic phase: 13 questions answered (one postponed), tables proposed, waiting for approval. No code yet                                                                                                                                                                                                                                                                                                                       |
| 2026-12-20 | Logic phase approved and built in four parts (section 6.2). Found and fixed while testing: a password could appear in the address if the form was sent before the page finished loading, the home page search ignored the choices, any web page was accepted as a video, branches without a phone had an empty link, emailed links left the clinic's address behind a proxy                                                  |
| 2026-12-20 | First website built from a real clinic's records, locally. It showed problems the samples hid, now fixed: English names lost their order inside Arabic text, large package quantities overlapped the text, booking offered specialties with no doctor, the chat button covered the phone's bottom bar, tab ids differed between server and browser. New option: hide the clinic's name beside a logo that already carries it |
| 2026-12-20 | Each branch can have its own photo (`branches.imageUrl`, set in the clinic content screen). The branch cards and the branch picker show it; a branch without one gets the section's shared picture                                                                                                                                                                                                                           |

| 2026-12-22 | A branch can have several photos (`branches.imageUrls`, in order, the first is the cover; the single photo became the first). Set in the clinic content screen, الفروع: add or upload several at once, remove, make one the cover. The branches section shows them taking turns on their own (they stop under the pointer, on focus, and when motion is off), or only the cover with the new option «صور الفرع». New variant «صور كل فرع»: one wide row per branch, the photos lead |
| 2026-12-22 | Packages: three new designs. «سلّم الباقات» (one row per package, the amounts line up and climb; made for many packages of one service, like a real clinic's 12 laser pulse packages), «الكمية أولًا» (the amount is the big figure), «اختر الباقة» (names beside one large detail panel). Package items now say whether they count sessions or units (`creditType`), so units read «١٬٥٠٠ نبضة» instead of «١٬٥٠٠×»; the unit's name is a section option. New option: the price of one session or unit and the saving against the dearest package of the same service (shown from 5%) |
| 2026-12-22 | Image control per screen size: a new option type `imageView` («عرض الصورة», group style) sets, for the computer, the tablet and the phone apart, the frame's shape or height, its width and alignment, fill or whole photo, the focus point (picked on the photo itself) and a zoom. A smaller screen follows the larger until changed. It becomes a small scoped stylesheet (`components/website/frame.tsx`, `lib/website/image-view.ts`), right from the first paint and checked value by value. On the main image of every section that has one: heroes, about, branches, steps, figures, gallery, reels, services feature, data list cards, doctors, the custom section's image block. Not yet: small round avatars, the before/after compare, video posters |
| 2026-12-22 | Rule: every slider moves by mouse drag and finger swipe, not only by buttons (also in `CLAUDE.md`). New `Slides` (one item at a time, Embla) now carries the branch photos; new `useSwipe` lets the single big review and the full-screen viewer be dragged |
| 2026-12-22 | Overflow pass, checked in a browser on every component and variant at 1440, 1100×600, 1024, 820, 390 and 320 wide, with no image settings and with extreme ones (tiny, very tall, very wide + 250% zoom): a zoomed photo is now always clipped by its frame (it covered the whole booking card); a frame that covers its box (`Frame fill`) is sized through the box; backgrounds and mosaic tiles take only fit, focus and zoom (`sizing={false}`); frames with text on the photo (gallery captions, reel titles, the stage hero card) keep a minimum height (`floor`); shapes never get wider than their space. Headers «الكبسولة العائمة», «اليافطة المعلقة» and «دليل التخصصات» hid their last link at 1024 wide: the link gap now gives way there (`navGapCss`). The InShape pages themselves showed no overflow at any size |
| 2026-12-22 | Each screen size can differ: a section can be hidden on the computer, the tablet or the phone (`hideOn`), and the tablet and the phone can have their own variant and layout options (`screens`, `lib/website/screens.ts`). The phone follows the tablet, the tablet the computer, until given its own. Texts, pictures and data stay one for all sizes, so search engines see the same page on every device; only the design changes. Every look is in the page and CSS shows the one for the screen (1024 / 768, the image settings' widths); anchors go to the copy that is shown. Editor: a size switch above the variant, bound to the preview, with «يظهر على …» and «مثل … / تصميم خاص بـ…»; a layout change made while looking at the phone is for the phone only, a text change is for all. Checked on save, frozen whole on publish |
| 2026-12-22 | The options panel shows only the options that change the chosen variant. `npm run website:manifest` measures it (`lib/website/inert.json`): it draws every variant with the sample clinic, also with each toggle and choice flipped, every empty picture and text filled, a clinic without photos and packages sold by the unit; an option counts when the design reads it while drawing or when changing it changes the drawing. 195 options across 54 variants are now hidden. Header, floating buttons, chat, booking, quiz and account are not measured (most of what they show waits for the visitor) and keep every option |
| 2026-12-22 | Dark mode. Every theme says whether it is on (`theme.darkMode`, required: on/off and a logo for dark backgrounds), and every palette carries its dark colours (`palette.dark`, required). No fallback for designs without them: the local sites were updated (InShape has it on, with dark colours made from its purple and cream). Visitors get it as their device says, and a sun/moon button in every header switches it; the choice is remembered by the browser and put back before the page is painted, so it never flashes. Every palette has dark colours (`palette.dark`): hand-made for the 10 ready ones, all checked for AA contrast; worked out for a clinic's own (`autoDark`), and they follow its light colours until edited. In dark mode brand-coloured bands become a deep shade so they do not glare; buttons keep the bright colour. A section can have its own backgrounds, colours and pictures for dark (`section.dark`, only those kinds of option, `lib/website/dark.ts`); such a section is drawn once per mode and CSS shows the right one. Editor: a light/dark switch next to the language one; in dark the preview, the colours page and the options panel show and change dark mode, with the on/off and logo above the preview |
| 2026-12-22 | The website owns the clinic's identity. `theme.brand` (required): the logo (header, footer), the logo for dark backgrounds (was `darkMode.logoUrl`), the browser tab icon (falls back to the logo) and the link-preview picture (falls back to the page's first picture). Edited from «هوية الموقع» at the top of the editor's page list; like the palette, it is in the draft and goes live on publish, and restoring a version brings it back. The clinic no longer has a logo or colours (`clinics.logoUrl`, `primaryColor`, `accentColor` dropped, with their fields in the platform's clinic forms and the upload that took colours from the logo). Everything else follows the published website: the dashboard, the platform's lists, sign-in and booking pages show `websites.logoUrl` (copied from the published version at every publish; the clinic's initials until one is published), and the clinic's sign-in, patient and standard landing pages take the published palette's primary and accent (`clinicThemeCss`, platform colours until published). The tab icon and link previews on the clinic's address come from the published brand. Migration `20261222000002_website_brand` moves each clinic's logo into its website's draft and versions; a clinic with no website row loses it |
| 2026-12-22 | "Show only when": an option that matters only while another is set a certain way is hidden otherwise (a field's `when`, now one condition or a list that must all hold; `withWhen` gives a shared option such as padding or corners a rule in one design). `npm run website:manifest` (and so `build`) fails when a rule hides an option that still changes the page. `npm run website:manifest -- --suggest` lists options that look as if they need a rule: it sets each toggle and choice to each value and changes the other options. New rules: the panel's picture only with the panel on, the featured tile's picture view only when it is featured, doctor photo view only with photos, footer branch corners only for cards, video hero padding not inside a card, the top bar's height only with the bar, floating buttons' spacing and distances not for the tab (and the side distance not for the bar), the account picture not for the card. The check found three wrong rules in the gallery (shape and filter buttons were hidden for the deck, where they work) and a leak (round shape rounded the mosaic tiles) |
| 2026-12-22 | Every list in the editor is put in order by dragging, with no up/down buttons: the page's sections, the items of any option (cards, steps, questions…), menu links, a section's parts, and a branch's photos (dragging one first makes it the cover). One shared list (`app/platform/website/_components/sortable.tsx`, on `@dnd-kit/sortable`): mouse, finger (on the grip), and keyboard (Space on the grip, arrows, Space), with Arabic screen reader announcements. A press that does not move still clicks |
| 2026-12-23 | A data list item (insurers, partners, instalment companies…) can have a second logo for dark mode (`imageDark`, «الشعار للوضع الداكن»), for logos whose letters are dark. It is drawn alone in dark mode and, on a published site whose visitor's mode decides, beside the first so CSS shows the one that fits (`site-light-only` / `site-dark-only`, as the site logo does); without it the one logo is used in both. Every layout of the list uses it |

## 10. Next phase: GitHub issue to add

> **Title:** Website builder: generate a site with AI
>
> **Goal:** In the platform dashboard, a button writes a first draft of a clinic's website from its
> real data and a short brief. A person reviews it and publishes it.
>
> **How it should work**
>
> - Input: the clinic (services, doctors, branches, reviews, photos) and a brief: style, what to
>   highlight, words to avoid, a website they like.
> - Output: the same JSON the editor saves. The AI chooses from `lib/website/manifest.json` (28
>   components, 144 variants, their fields) and never writes code.
> - The answer is checked with the same server check as a normal save. A bad answer is corrected or
>   refused, never saved.
> - It fills the draft only. Publishing is always a person's decision. An existing draft is kept as
>   a version first.
>
> **Rules**
>
> - No invented facts: no numbers, certificates, reviews or prices that are not in the clinic's data.
> - Two clinics should not get the same design: show the AI what nearby clinics use.
> - Count the cost with the existing AI usage screens.
>
> **Done when:** a draft for a clinic with real data opens in the editor without errors, has every
> required page, and contains no claim that is missing from the clinic's data.
