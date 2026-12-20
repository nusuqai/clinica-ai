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

| Topic           | Decision                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| Order of work   | Components first, UI only. No database, saving, publishing or integrations until the components are approved |
| Where it lives  | Platform admin dashboard only (`/platform/website`)                                                          |
| Two ways in     | **المكونات**: open one component and test it. **مواقع كاملة**: a whole website with all its configuration    |
| Composition     | Pick components from the pool and order them freely. Also build a section from smaller pieces                |
| Variants        | Really different layouts, not recolors. Few components, many variants through config                         |
| Who can use     | Any clinic, any component. No specialty tags                                                                 |
| Config          | Full freedom: text, images, order of parts, hide or show, colors, sizes, spacing                             |
| Colors          | Ready palettes, custom palettes, gradients. No dark mode for now                                             |
| Fonts           | Ready heading + text pairs                                                                                   |
| Language        | Arabic first (RTL), with English                                                                             |
| Animation       | One level for the whole site: none, subtle, rich. Always respects `prefers-reduced-motion`                   |
| Data            | Doctors, services, prices, offers come from the clinic's data. A section with no data hides itself           |
| Reference sites | We take layout ideas and build our own versions. No copying of code, images or text                          |
| Out of bounds   | Branch `feat/website--builder` (earlier attempt) is not read or reused                                       |

## 3. How it fits together

```
Site
 ├─ theme        palette, fonts, animation level
 ├─ media        images and videos uploaded for this website only
 └─ pages[]      address, title, required or custom
     └─ sections[]   component id + only the options that differ from its defaults
```

- **Component**: a section design with its options (`defineComponent`).
- **Variant**: a named starting point of a component (a set of options).
- **Custom section**: a section put together from pieces (heading, text, buttons,
  image, video, numbers, or any existing component).
- **Parts**: the pieces inside a section (badge, heading, text, buttons, rating…).
  Where a component lists its parts, each can be moved or hidden.
- **Link**: any button or link can go to a page, a section of a page, an external
  address, WhatsApp with a ready message, or a phone call.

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

**Recommendation: yes, do both, with one rule: a required page cannot be deleted, but
its design is as free as any other page.**

| Required page   | Address     | Why it must exist                                                      |
| --------------- | ----------- | ---------------------------------------------------------------------- |
| الرئيسية        | `/`         | The site needs a front door                                            |
| الخدمات         | `/services` | Lists what can be booked; WhatsApp and the AI assistant can link to it |
| الأطباء         | `/doctors`  | Same, for doctors                                                      |
| الفروع والتواصل | `/contact`  | Addresses, hours, phones; patients and Google both look for it         |

- Required pages start from a good default, so a new clinic is never empty. Their
  address is fixed, so links we send on WhatsApp never break.
- If a clinic has no services yet, the page stays in the builder but leaves the menu
  (planned for the logic phase; today the menu switch is set by hand).
- Custom pages (about us, an offer, a campaign, one specialty) are free: any name,
  address and sections; they can be copied or deleted.
- **Details pages** (one service, one doctor) should be a single design filled with
  each record, not a page built by hand for every service. They come with the logic
  phase because they need real records.
- Booking stays the existing booking flow; the builder only links to it.

## 6. Status

Legend: ✅ built (UI only, awaiting review) · ⬜ not started

| #   | Request                      | Built                                                                                                                                                   | State |
| --- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1   | Image galleries              | `media-gallery`: mosaic, trusted strip, circles, wide slider, two opposite strips                                                                       | ✅    |
| 2   | Pages and links              | Site builder: add, copy, rename, move address, delete pages. One link picker everywhere: section, page, section of a page, external, WhatsApp, call     | ✅    |
| 3   | Before/after + WhatsApp      | `results-cases`: slider, one large case, tap grid, story. Two WhatsApp buttons that name the case                                                       | ✅    |
| 4   | Heroes: cases and video      | `hero-case`: wide, tall with numbers, dark. `hero-video`: full, centered, card over video, numbers strip                                                | ✅    |
| 5   | Counting numbers             | `stats-numbers`: row, cards, photo tiles, rings, one giant. Also a part of `hero-case`, `hero-video`, `hero-stage`, `about-profile`                     | ✅    |
| 6   | Assessment                   | `assess-quiz`: question beside answers, one large question, chat. Ends with service, price, doctor, nearest date                                        | ✅    |
| 7   | Reviews slider + source      | `reviews-slider`: cards, centered, two streams, deck. Sources: Google, patient, Facebook, Instagram                                                     | ✅    |
| 8   | Build your own section       | `custom-section`: 7 pieces plus any ready component, in one to three columns                                                                            | ✅    |
| 9   | Media                        | Library dialog: upload, choose an uploaded file, or paste an address                                                                                    | ✅    |
| 10  | FAQs                         | `help-faq`: written here, general, one service, or all by topic                                                                                         | ✅    |
| 11  | Services on a diagram + more | `services-diagram`: teeth, face, body, with a point editor. `services-showcase`: cards, slider, photos, rows, list. `services-panels`: expanding photos | ✅    |
| 12  | Required and custom pages    | Four required pages, custom pages free (section 5)                                                                                                      | ✅    |
| 13  | Steps                        | `steps-flow`: story by year, side line, stages, slider, color blocks                                                                                    | ✅    |
| 14  | RICCI ideas                  | `hero-stage` "arch", `media-reels` (fan, center, slider, row), `services-panels`                                                                        | ✅    |
| 15  | Chosen heroes and about      | `hero-stage`: offset, edge, portrait, card. `about-profile`. `trust-ticker`                                                                             | ✅    |
| ★   | Dynamic sections             | Parts order and hiding, section color, background, variants, hide or move any section                                                                   | ✅    |

Also new: `contact-branches` (branch picker or cards), needed by the contact page.

Rules worth knowing:

- Choosing a variant keeps any text the person wrote and changes everything else.
- A link to a section that is not on the open page goes to the page that has it
  (`ANCHOR_PAGE` in `lib/website/links.ts`). The public site must do the same.
- Changing a page's address updates every link that points at it.
- All sample numbers, reviews, cases and doctors are invented. The two sample videos
  were made from the landing page photos.

## 7. Waiting for the logic phase

Nothing below exists yet. It needs approval of the components first.

- **Saving and publishing** sites, pages and their history; the public site on the clinic's address.
- **Media storage**: a place for website images and videos, apart from patient files,
  with size limits and automatic resizing. Today an uploaded file lives in the open
  browser tab only.
- **New clinic data**: before/after cases (with written patient consent), website
  reviews and their source, insurers, questions per service, quiz questions, diagram
  points, photos for services, doctor photos, patient complaints.
- **Reviews**: patient feedback already exists in `AppointmentFeedback`, but showing it
  publicly needs the patient's consent. Google reviews need a Google connection, whose
  limits must be checked before we promise "all reviews". Instagram and Facebook reviews
  would be typed in with a link.
- **Nearest date** in the quiz and doctor cards from real availability.
- **Quiz answers** sent on WhatsApp are health information: decide whether to store them.
- **AI assembly** of a site from the registry.

## 8. Open questions

1. Are the four required pages right, or should offers or FAQs be required too?
2. Should clinics edit their own site later, or only the platform team?
3. Who confirms that a patient agreed to show their before/after photos?

## 9. Work log

| Date       | Work                                                                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-19 | Reference sites collected and sorted. Approach agreed                                                                                                                      |
| 2026-12-19 | Catalogue, 4 headers, 4 footers, colors, fonts (commit `7127df0`)                                                                                                          |
| 2026-12-19 | 21 sections from our own ideas and 4 sample sites                                                                                                                          |
| 2026-12-19 | Owner's 15 ideas received, reference sites studied in the browser, this document written                                                                                   |
| 2026-12-19 | The 15 requests: 17 new components with named variants, media library, link picker, quiz, diagram and section editors, site builder with pages. Samples are now multi-page |
