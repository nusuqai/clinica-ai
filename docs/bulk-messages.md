# WhatsApp campaigns (bulk messages): feature spec

Status: **spec, not built yet**. Branch `feat/whatsapp-campaigns` (from `main`, with
`feat/whatsapp-saved-contact-names` merged in). Everything below was decided with
the product owner in a Q&A on 2026-12-23/24. Items under
[Not in this phase](#11-not-in-this-phase) were decided against for now.

---

## 1. Why

Clinics want to send one message (an offer, a new service, an announcement) to
most or all of their contacts, usually right after linking a phone and syncing its
history. Later, campaigns will announce offers and send coupon codes
(`docs/offers-coupons-referrals.md`, paused).

The two WhatsApp connections behave differently, so a campaign has two shapes:

|                  | Unofficial (Evolution)                             | Official (Meta Cloud API)                                                                                                       |
| ---------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| What can be sent | any text, plus one image or file                   | free text **only inside the 24h window**; a template outside it                                                                 |
| Main risk        | the number gets **banned** for spam-like behaviour | template **paused** for low quality; number restricted                                                                          |
| Daily limit      | ours: a per-campaign cap per number                | Meta's: unique people started per rolling 24h (250 / 2,000 / 10K / 100K / unlimited), shared by the whole Meta business account |
| Money            | units only                                         | units + Meta's per-message charge for templates                                                                                 |

---

## 2. Concepts

- **Campaign**: name, type (`EVOLUTION` or `META_CLOUD`, never mixed), the numbers
  that send it, one recipient list per number, content, limits, schedule.
- **Recipient**: one person on one number in one campaign. A person is never on
  two numbers of the same campaign.
- **Opted out**: a contact who asked for no more promotional messages. Campaigns skip
  them unless the campaign says otherwise (§6).
- **Home branch**: the branch a patient visits most (§4.3).

---

## 3. Who can use it

- New permission key **`campaigns`** (`lib/permissions.ts`: `PERMISSIONS`,
  `PERMISSION_META` with scope `clinic`, `PERMISSION_HOME`). ADMIN has it
  implicitly. Stored as a string on `ClinicRole.permissions`, so no migration.
- Clinic dashboard only. **No approval step**: the clinic admin is responsible.
  **No platform floor** on limits: each clinic chooses its own.
- Sidebar (`components/general/nav-config.ts`): a new **الحملات** item with
  children **الحملات** (list + create) and **قائمة الإيقاف** (opted-out list).

---

## 4. Audience

### 4.1 Sources

1. **Our contacts**: every customer conversation in the inbox (synced history
   included) plus every clinic patient with a phone, merged by phone. Always
   excluded: `Conversation.kind = STAFF_ASSISTANT`, groups, contacts with no
   usable phone or WhatsApp id.
2. **Pasted numbers**: one per line, phone only. Normalized with `lib/phone.ts`
   (`01…` to `201…`, Arabic digits), duplicates removed, invalid lines listed before
   saving. After a successful send a pasted number gets an inbox conversation
   (`getWhatsappThread`), so replies thread normally.

**Hidden numbers.** WhatsApp hides many contacts' phone numbers (an Evolution `…@lid` chat id, or a Meta BSUID). Every inbox conversation is still listed: a recipient and an opt-out are keyed by an _address_, the phone digits or that chat id (`lib/campaigns/shared.ts`). The dashboard shows «رقم مخفي». A `…@lid` is only reachable from WhatsApp Web numbers and a BSUID only from the official number; otherwise the person is skipped as `HIDDEN_NUMBER`. A hidden chat whose "name" is just its id digits counts as having no name. Pasted phones can't be matched to a hidden chat.

### 4.2 One list per number (the chosen way)

1. Pick the numbers that will send. Only connected numbers of the campaign's type.
2. For **each number**, build its list. All contacts are selected by default, with
   optional filters, then untick exclusions or pick a few. The filters are:
   - home branch
   - last visit before or after a date
   - never booked

   Each number's list starts pre-filtered to _contacts who chatted with this
   number or whose home branch is this number's branch_. Staff can change that.

3. **Overlap**: if a person ends up on two numbers' lists, they stay on **the number
   they chatted with most recently**. If they chatted with neither, they stay on
   the first number they were added to, and are removed from the other list. The
   review screen shows how many were moved.

### 4.3 Home branch

- Stored per clinic on the patient's `ClinicMember` row (`homeBranchId`,
  `homeBranchManual`).
- Computed as the branch with the most completed appointments, ties going to the
  most recent. Recomputed when an appointment completes, unless it was set by hand.
- With no appointments, the branch of the number they chat with is used at read
  time.
- Shown and editable on the patient page.

### 4.4 Automatic exclusions (shown with counts and names on the review screen)

| Reason                       | Rule                                                                                                      |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| Opted out                    | on the opted-out list, unless the campaign includes them (§6)                                             |
| Messaged recently            | got a campaign message in the last **N days** (a per-campaign setting, pre-filled from the last campaign) |
| In another active campaign   | still pending in another scheduled, queued or running campaign, on any number                             |
| Not on WhatsApp (unofficial) | Evolution's "on WhatsApp?" check, run when the list is saved. Labelled in the final report                |
| Duplicate / invalid          | removed when pasting or merging                                                                           |

---

## 5. Content

- **Plain text only, no variables** in this phase.
- **Unofficial**: the message text, plus **one optional image or file**, and **any
  number of optional extra text versions**. Versions rotate between recipients so
  not everyone gets the identical text.
- **Official**:
  - **Text**, sent to recipients whose 24h window is open **at the moment of
    sending**. It is checked per recipient right before the send, because
    it is cheaper than a template.
  - **Fallback template**, for everyone else. It is picked from the approved
    MARKETING/UTILITY templates listed live from Meta. Templates are created in
    Meta's WhatsApp Manager, not in our app. If the template has variables, staff
    type **one fixed value per variable** for everyone.
  - The text and the template are chosen separately, shown side by side with the
    existing `WhatsappPreview`.
  - Code change: `listMessageTemplates` must page past 100 templates.
- **Opt-out line**: an optional (per-campaign) line at the end of the message,
  «للإيقاف أرسل: إلغاء». On official templates the clinic's own template must carry
  it or a "Stop" button; we can't append to a template.

---

## 6. Opt-out

- **Ways in**:
  - The patient replies with a stop keyword («إلغاء», «الغاء», «stop»; exact message,
    normalized).
  - Meta's `user_preferences` webhook ("stop marketing").
  - A Meta send fails with **131050**.
  - Staff add them by hand.
- Stored as `MarketingOptOut { clinicId, phone, source, campaignId?, createdAt }`,
  keyed by phone, so it covers patients, conversations and pasted numbers alike.
- It **only blocks campaigns**: chat, AI replies and appointment reminders continue.
- **«قائمة الإيقاف» page**: search, add, and remove (when the patient asks to
  receive offers again).
- **Per-campaign option «إرسال للمُلغين أيضًا»** (off by default) includes
  opted-out people. It has a clear warning. On the official number Meta still
  refuses anyone who used Meta's own "Stop" (131050). They show as failed and cost
  nothing.

---

## 7. Sending

### 7.1 Limits (per campaign, pre-filled from the clinic's last campaign, all editable)

- **Gap** between two messages on the same number: random between min and max.
  Default 30–90 s.
- **Daily cap per number**: default 200.
- **Sending hours** (optional, on by default): 10:00–21:00 clinic time. Outside
  them sending waits for the next window.
- **Validation**: the form checks the cap against the gap and hours. With
  30–90 s and 10:00–21:00 a number can send at most about 660 a day. The form
  shows "the most these settings allow is X" when the cap is higher, and "200
  messages take about 3 h 20 min a day" otherwise.
- **Official**: Meta's tier is read from
  `whatsapp_business_manager_messaging_limit`. Unique template recipients in the
  rolling 24h are counted; the rest carries over to the next days, with a warning
  on the review screen ("takes about 3 days at your Meta limit").

### 7.2 Schedule and control

- **Send now** (starts immediately, under the limits) or **schedule** (a date and
  time).
- **One running campaign per number.** A campaign whose number is busy is
  `QUEUED` and starts when that number frees up.
- Pause, resume and cancel at any time. Cancel leaves the sent messages as they
  are and marks the rest cancelled.

### 7.3 Engine

- **Supabase pg_cron + pg_net, not Inngest**, like the debounce processor
  (`prisma/sql/debounce-pgcron.sql`). A new `prisma/sql/campaigns-pgcron.sql`
  POSTs to `/api/cron/campaigns` every 10 s, guarded by `where exists` so nothing
  runs while no campaign is due:
  - a `SENDING` number whose `nextSendAt` has passed
  - a `SCHEDULED` campaign whose `scheduledAt` has passed
  - a recipient whose `retryAt` has passed
- Each tick:
  - starts due scheduled campaigns
  - claims every due number with `FOR UPDATE SKIP LOCKED`, so a number is never
    sent from twice at once
  - sends **one** message per due number, after re-checking everything (opted
    out, window, hours, daily cap, units, number connected)
  - sets that number's `nextSendAt` = now + a random gap (or the next sending
    window / the next day when the cap or Meta's limit is reached)

  The gap is therefore never shorter than chosen; it can be up to one tick longer.

- A number that has to wait for another campaign stays `WAITING`. When a
  campaign on that number finishes, the next `WAITING` one on it becomes `SENDING`.
- **Before each send** the `Message` row is written first (`senderType: ADMIN`,
  `metadata.campaignId`, `deliveryStatus: QUEUED`), and the provider id is stored
  after. Otherwise Evolution's echo (`claimOwnEcho`, `server/services/evolutionSync.ts`)
  would be taken for a manual reply and **turn the AI off** for that patient.
- **Retries** (units are charged only on a successful send, so retries are free):
  - **Temporary**: network error or timeout, provider 5xx, Meta 130429 (too
    fast) or 131056 (too many to one person). Retried up to **3 times**, after
    1, 5 and 15 min (`retryAt`); the rest of the list keeps sending meanwhile.
    After the 3rd failure the recipient is `FAILED`.
  - **Meta 131049** (per-person marketing limit): retried **once after 24 h**,
    then `FAILED`.
  - **Permanent, no retry**:
    - 131026: `SKIPPED` / not on WhatsApp
    - 131050: added to the opted-out list, `SKIPPED`
    - 130403 (blocked): `FAILED`
    - invalid number: `FAILED`
    - an Evolution 400: `FAILED`
  - **Affects everyone, so the number or campaign pauses instead**:
    - disconnected / banned, or 5 failures in a row: the number pauses
    - 132015 / 132016 (template paused or disabled), or 132000 (wrong template
      values): the campaign pauses
    - units ran out: the campaign pauses
  - **No double sends**: before retrying a timed-out send, check whether it was
    confirmed after all (Evolution's echo, or a Meta status for its wamid). If
    it was, mark it `SENT` instead of sending again.

### 7.4 Number trouble and paused recipients

- A number **auto-pauses** after **5 failures in a row**, or when it disconnects
  or is banned.
- Its remaining recipients become `PAUSED`. Staff can either:
  - resume once the number is back, or
  - **move paused recipients** (some or all) to another connected number of the
    same type, which then sends them.

### 7.5 Replies

A campaign message sits in the conversation like a staff message. A reply goes
through the normal path (`processInboundWhatsApp` → AI agent) and the AI sees the
campaign message in its context. On the official number the reply also opens the
24h window.

---

## 8. Units

- Units become **decimal** (`ClinicAiCredit.unitBalance`, `AiUnitLedger.amount` /
  `balanceAfter`, `AiUsageLog.unitsCharged` to `Decimal(12,2)`). Local rows are
  migrated, no compatibility layer.
- **Prices are absolute** (0.5 means each message costs 0.5 units), one per kind:
  - AI reply to a patient (`REPLY`)
  - staff assistant (`STAFF_REPLY`, dashboard and WhatsApp)
  - **campaign message** (new kind `CAMPAIGN`)
- They are set **per clinic** by the platform admin on the clinic's page
  (`ClinicAiCredit.replyUnitPrice` / `staffReplyUnitPrice` / `campaignUnitPrice`,
  default 1). No platform-wide setting. Replaces `UNITS_PER_REPLY` in
  `server/services/aiCredit.ts`.
- Charged **per message actually sent**. Skipped and failed messages are free.
- **Start check**: the dashboard refuses to start a campaign whose pending
  recipients × price is more than the balance, e.g. «تحتاج 400 وحدة، رصيدك 250».
  If units run out mid-way the campaign pauses (alert §9).
- **Cost preview** on the review screen:
  - units for both kinds of number
  - for official campaigns, plus **Meta's estimated charge** for template
    recipients: count by country × marketing rate, from a rate table the platform
    admin keeps up to date
- Campaign usage is its own line in the AI usage reports, like staff replies.

---

## 9. Alerts

New `StaffEvent` values routed like the existing ones (dashboard **and WhatsApp**,
like escalations). They go to the campaign creator and the clinic admins by default:

- `CAMPAIGN_FINISHED`
- `CAMPAIGN_PAUSED`: number disconnected or banned, 5 failures, units out,
  template paused
- `CAMPAIGN_NEEDS_ACTION`: paused recipients waiting to be moved

---

## 10. Analytics (campaign page, live)

- **Progress**: total, sent, remaining, skipped by reason (opted out, recent,
  other campaign, not on WhatsApp), failed with the reason, and paused. Per number
  and in total.
- **Engagement**:
  - delivered
  - read (a minimum: people with read receipts off only show delivered)
  - **replied** (any reply from a recipient after their message)
  - opted out because of this campaign
- **Delivery statuses are new work**:
  - `MessageDelivery` gains `DELIVERED` and `READ`
  - Meta: `statuses` in the webhook are parsed (today they are skipped)
  - Evolution: subscribe to `MESSAGES_UPDATE`
- **Units**: used by the messages, and separately the AI replies the campaign
  started.
- **Expected finish time**: from what is left, the gap, the cap, the hours and
  Meta's limit. Updated as it runs.
- **Appointments from the campaign**: appointments booked by **this campaign's
  recipients only** (matched by patient, by a chat of theirs (hidden numbers), or
  by phone for pasted numbers that later registered). Each such appointment shows
  a «حملة: <name>» label on the board card, its popup and its detail page.
- **Live refresh**: while the campaign runs, the page re-reads the numbers and the
  recipients table every `max(gapMinSec, 10)` seconds (the sender's cron tick is
  10 s, so nothing changes faster), skipping hidden tabs.
  - They must be booked within the **attribution window** after their message,
    default 7 days and editable per campaign.
  - If two campaigns qualify, the most recent one gets it.
  - Shown as a count and expected revenue (`estimatedTotal`).
  - Stamped on the appointment at creation (`Appointment.campaignRecipientId`).

---

## 11. Data model (sketch)

```
enum CampaignStatus { DRAFT SCHEDULED QUEUED RUNNING PAUSED FINISHED CANCELLED }
enum CampaignRecipientStatus { PENDING SENT DELIVERED READ FAILED SKIPPED PAUSED CANCELLED }
enum CampaignSkipReason { OPTED_OUT RECENT OTHER_CAMPAIGN NOT_ON_WHATSAPP INVALID }

model Campaign {
  id, clinicId, name, provider WhatsappProvider, status
  text String, variants String[], mediaPath?, mediaMime?, mediaName?
  templateName?, templateLanguage?, templateValues String[]
  appendOptOutLine Boolean, includeOptedOut Boolean
  gapMinSec Int, gapMaxSec Int, dailyCap Int
  hoursEnabled Boolean, hoursStart String?, hoursEnd String?
  cooldownDays Int, attributionDays Int
  scheduledAt?, startedAt?, finishedAt?, createdById
}
model CampaignNumber { campaignId, whatsappConfigId, status, pausedReason? }
model CampaignRecipient {
  id, campaignId, whatsappConfigId, phone, profileId?, conversationId?
  status, skipReason?, errorCode?, variantIndex?, usedTemplate Boolean
  messageId?, sentAt?, deliveredAt?, readAt?, repliedAt?, unitsCharged Decimal?
  @@unique([campaignId, phone])
}
model MarketingOptOut { clinicId, phone, source, campaignId?, createdAt  @@unique([clinicId, phone]) }
```

Plus:

- `ClinicMember.homeBranchId` / `homeBranchManual`
- `Appointment.campaignRecipientId`
- `MessageDelivery` += `DELIVERED`, `READ`
- `AiUsageKind` += `CAMPAIGN`
- `StaffEvent` += the three values in §9
- the decimal unit columns and per-clinic price columns
- a Meta rate table

---

## 12. Not in this phase

- Variables / fill-in fields (name, branch, coupon code). Plain text only.
- CSV import with names.
- Creating Meta templates in our app (use WhatsApp Manager).
- Mixing official and unofficial numbers in one campaign.
- Approval workflow; platform-enforced limit floors.
- Coupons and offers inside messages (after `docs/offers-coupons-referrals.md`).

---

## 13. Build order

1. Units to decimal + per-kind prices per clinic + reports line.
2. Delivery statuses (Meta `statuses`, Evolution `MESSAGES_UPDATE`).
3. Opted-out list: model, keyword / Meta webhook / 131050, the page.
4. Home branch: column, recompute, patient page.
5. Campaign models + permission + sidebar.
6. Create flow: numbers, per-number lists, filters, overlap, exclusions,
   WhatsApp check, content, limits, cost preview, schedule.
7. Engine: pg_cron tick route, pacing, window/template choice, errors, auto-pause,
   moving paused recipients, one campaign per number.
8. Alerts.
9. Campaign page analytics + appointment attribution.
