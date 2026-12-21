import "#server-only";
import { z } from "zod";
import type { DynamicStructuredTool } from "@langchain/core/tools";
import { prisma } from "../../lib/prisma";
import * as Catalog from "../../server/services/catalog";
import * as Packages from "../../server/services/packages";
import { listCategories } from "../../server/services/catalog";
import { SERVICE_KIND_LABEL, durationText, servicePriceText, tierRangeLabel } from "../../lib/catalog";
import { creditLineText } from "../../lib/packages";
import { practitionerName, doctorSexLabel, doctorTitleLabel } from "../../lib/doctor-title";
import { formatFee } from "../../lib/currency";
import { askForFilter, capIds, idListField, jsonTool, shouldAskForFilter, showAllField } from "./shared";
import { termsMatcher } from "../../lib/search-text";
import {
  MAX_RANGE_DAYS, dayFilterFields, findSchedule, hasDayFilter, hoursEntry, resolveDays } from "./schedule";

// The service catalog for the agent (every caller): what the clinic offers,
// at what price in which branch, with which live offer, who provides it, and
// the prepaid packages for sale. Design: docs/services-and-packages.md §5.

const SERVICES_LIMIT = 30;

/** Agent-facing shape of one service (with its live offer, priced for the branch). */
function serviceForAgent(s: Catalog.PublicService, opts: { withNotes: boolean }) {
  // A service priced per practitioner (no base price) — e.g. the كشف migrated
  // from each doctor's old fee: the price comes from list_service_providers.
  const perProvider =
    s.price == null && (s.pricingType === "FIXED" || s.pricingType === "PER_UNIT" || s.pricingType === "STARTING_FROM");
  const priceText = perProvider
    ? "يختلف حسب مقدم الخدمة (السعر في list_service_providers)"
    : servicePriceText(s);
  return {
    id: s.id,
    name: s.name,
    category: s.categoryName,
    categoryId: s.categoryId,
    kind: SERVICE_KIND_LABEL[s.kind],
    price: priceText,
    // When the offer changes the price, both are given so the agent can show
    // the original struck through.
    offer: s.offer
      ? {
          label: s.offer.label,
          priceAfterOffer:
            s.offer.price != null
              ? s.pricingType === "PER_UNIT"
                ? `${formatFee(s.offer.price)} / ${s.unitLabel ?? "وحدة"}`
                : formatFee(s.offer.price)
              : null,
          endsOn: s.offer.endsAt,
        }
      : null,
    // AFTER_SERVICE: no fixed price; the practitioner sets it at the session
    // (within priceRange when one is given). See the booking prompt, step 2.
    ...(s.pricingType === "AFTER_SERVICE" && { priceDecidedAfterService: true }),
    unit: s.unitLabel,
    // PER_UNIT: the fewest units the patient can book.
    ...(s.pricingType === "PER_UNIT" &&
      s.minQuantity && { minQuantity: `${s.minQuantity} ${s.unitLabel ?? "وحدة"}` }),
    duration: durationText(s.durationMin),
    bookable: s.bookable,
    // Operations are never booked here: the patient asks, the team arranges it.
    ...(s.kind === "OPERATION" && {
      operation: true,
      howToGetIt:
        "عملية: لا تُحجز عبر المساعد. سجّل طلب المريض بـ request_operation وسيتواصل معه فريق العيادة لتجهيزها وتحديد موعدها.",
    }),
    description: s.description,
    // Internal guidance from the clinic (follow it, never quote it) — on search
    // results too, so a question it answers doesn't need a get_service call.
    agentNotes: s.agentNotes,
    ...(opts.withNotes
      ? {
          tiers: s.tiers.length
            ? s.tiers.map((t) => `${tierRangeLabel(t)}: ${formatFee(t.price)}`)
            : undefined,
          branches: s.branches.map((b) => ({
            branchId: b.id,
            branch: b.name,
            price: b.price != null ? formatFee(b.price) : null,
          })),
          prepInstructions: s.prepInstructions,
        }
      : { branches: s.branches.map((b) => b.name) }),
    providers: s.providerCount,
    // Needs an exam first; the practitioner decides at the visit. Booking adds
    // the exam automatically unless the patient still holds a valid approval.
    requiresPreCheck: s.preCheck
      ? {
          preCheckService: s.preCheck.serviceName,
          preCheckFreeIfDone: s.preCheck.feeDeducted,
        }
      : undefined,
  };
}

export function serviceTools(clinicId: string): DynamicStructuredTool[] {
  /** Active packages for sale in `branchId` that cover `service` (by its category or the service itself). */
  function packagesCovering(
    packages: Packages.PackageView[],
    service: { id: string; categoryId: string },
    branchId: string
  ) {
    return packages.filter(
      (p) =>
        p.isActive &&
        (p.allBranches || p.branches.some((b) => b.branchId === branchId)) &&
        p.items.some((i) => i.categoryId === service.categoryId || i.serviceIds.includes(service.id))
    );
  }

  /**
   * The light marker put on every service the agent sees: only whether a live
   * offer and/or packages for sale exist for it in this branch — no details.
   * The agent mentions them and calls get_service_savings only if the patient
   * wants to hear more. Omitted (undefined) when there is nothing.
   */
  function savingsFlag(
    service: Catalog.PublicService,
    packages: Packages.PackageView[],
    branchId: string
  ) {
    const hasOffer = !!service.offer;
    const hasPackages = packagesCovering(packages, service, branchId).length > 0;
    return hasOffer || hasPackages ? { hasOffer, hasPackages } : undefined;
  }

  /**
   * Prices, offers and packages differ per branch, so nothing is quoted without
   * one. A given branch is checked; with none, a one-branch clinic uses it, and
   * a multi-branch clinic gets back the branches to ask the patient about.
   */
  async function resolveBranch(
    branchId: string | null | undefined
  ): Promise<{ branchId: string } | { ask: ReturnType<typeof askForFilter> & { needsBranch: true } } | { error: string }> {
    const branches = await prisma.branch.findMany({
      where: { clinicId, isActive: true },
      select: { id: true, name: true, address: true },
      orderBy: [{ isMain: "desc" }, { name: "asc" }],
    });
    if (branchId) {
      return branches.some((b) => b.id === branchId)
        ? { branchId }
        : { error: "الفرع غير موجود — استخدم list_branches لمعرفة الفروع" };
    }
    if (branches.length === 1) return { branchId: branches[0].id };
    return {
      ask: {
        ...askForFilter(
          branches.length,
          "في أي فرع؟ الأسعار والعروض والباقات تختلف من فرع لآخر.",
          branches.map((b) => ({ label: b.name, args: { branchId: b.id } }))
        ),
        needsBranch: true,
      },
    };
  }

  return [
    jsonTool(
      {
        name: "search_services",
        description:
          "ابحث في خدمات العيادة (كشف، جلسات، إجراءات، تحاليل…) مع سعرها في الفرع والعرض الساري فيه. ضع كل الكلمات في queries في استدعاء واحد: عدة خدمات معاً («كشف وتقشير وليزر» ← [\"كشف\",\"تقشير\",\"ليزر\"]) ومعها مقابلها الإنجليزي لأن أسماء الخدمات قد تكون بالإنجليزية (مثل [\"ليزر\",\"Laser\"]، [\"شعر\",\"Hair\"]) — لا تعد البحث كلمةً كلمة. صفِّ أيضاً بالتصنيفات، أو بطبيب (doctorId: ما يقدّمه)، أو onlyWithOffer=true لسؤال «العروض». مرّر branchId دائماً: الأسعار والعروض والخدمات تختلف من فرع لآخر؛ بدونه تعود needsBranch=true مع الفروع كخيارات. عند طلب عام بلا بحث تُعيد التصنيفات كخيارات.",
        schema: z.object({
          queries: z
            .array(z.string())
            .nullable()
            .describe("كلمة بحث أو أكثر (أسماء خدمات أو تصنيفات، بالعربي والإنجليزي)"),
          categoryIds: idListField.describe("تصنيف أو أكثر (اختياري)"),
          doctorId: z.string().nullable().describe("فقط الخدمات التي يقدّمها هذا الطبيب (اختياري)"),
          onlyWithOffer: z.boolean().nullable().describe("true للخدمات التي عليها عرض ساري فقط"),
          branchId: z.string().nullable().describe("معرّف الفرع من list_branches (اختياري)"),
          showAll: showAllField,
        }),
      },
      async (input) => {
        const branch = await resolveBranch(input.branchId);
        if ("ask" in branch) return branch.ask;
        if ("error" in branch) return branch;
        const queries = capIds(input.queries, 12);
        const categoryIds = capIds(input.categoryIds, 10);
        let services = await Catalog.listPublicServices(clinicId, {
          queries,
          categoryIds,
          doctorId: input.doctorId,
          branchId: branch.branchId,
        });
        if (input.onlyWithOffer) services = services.filter((s) => !!s.offer);
        const filtered = !!(queries.length || categoryIds.length || input.doctorId || input.onlyWithOffer);
        if (shouldAskForFilter(filtered, input, services.length) && services.length > 12) {
          const categories = await listCategories(clinicId);
          return askForFilter(
            services.length,
            "أي نوع من الخدمات تبحث عنه؟",
            categories
              .filter((c) => c.isActive && services.some((s) => s.categoryId === c.id))
              .map((c) => ({
                label: c.name,
                args: { categoryIds: [c.id], branchId: branch.branchId },
                count: services.filter((s) => s.categoryId === c.id).length,
              }))
          );
        }
        const packages = await Packages.listPackages(clinicId, null);
        // Which words found nothing, so the agent doesn't keep retrying synonyms.
        const noMatchFor =
          queries.length > 1
            ? queries.filter(
                (q) =>
                  !services.some((x) => termsMatcher([q])(`${x.name} ${x.categoryName} ${x.description ?? ""}`)),
              )
            : [];
        return {
          branchId: branch.branchId,
          total: services.length,
          ...(noMatchFor.length && {
            noMatchFor,
            noMatchNote:
              "هذه الكلمات لم تطابق أي خدمة في هذا الفرع. إن جرّبت مقابلها العربي والإنجليزي فأخبر المريض أنها غير متاحة في هذا الفرع (أو اعرض أقرب بديل من النتائج) بدل إعادة البحث.",
          }),
          services: services.slice(0, SERVICES_LIMIT).map((s) => ({
            ...serviceForAgent(s, { withNotes: false }),
            savingsAvailable: savingsFlag(s, packages, branch.branchId),
          })),
          ...(services.length > SERVICES_LIMIT && {
            note: "النتائج كثيرة — اطلب من المستخدم تحديد الخدمة أو التصنيف.",
          }),
          ...(services.length === 0 && {
            note: "لا نتائج — جرّب كلمات أخرى أو مرادفات بالإنجليزية في queries، أو تصفّح التصنيفات بدون queries.",
          }),
        };
      }
    ),
    jsonTool(
      {
        name: "get_service",
        description:
          "تفاصيل خدمة أو أكثر (حتى ١٠ في استدعاء واحد — لا تستدعها مرة لكل خدمة): السعر في كل فرع، شرائح الأسعار، العرض الساري، المدة، تعليمات قبل/بعد الزيارة، وملاحظات داخلية من العيادة لك (agentNotes: اتبعها ولا تقتبسها للمريض).",
        schema: z.object({
          serviceIds: z.array(z.string()).describe("خدمة أو أكثر من search_services"),
          branchId: z
            .string()
            .nullable()
            .describe("الفرع: السعر والعرض يختلفان من فرع لآخر (بدونه تُعاد الفروع لتسأل المريض)"),
        }),
      },
      async ({ serviceIds: given, branchId: givenBranch }) => {
        const ids = capIds(given, 10);
        if (!ids.length) return { error: "مرّر serviceIds" };
        const branch = await resolveBranch(givenBranch);
        if ("ask" in branch) return branch.ask;
        if ("error" in branch) return branch;
        const branchId = branch.branchId;
        const [rows, packages] = await Promise.all([
          Catalog.listPublicServices(clinicId, { ids, branchId }),
          Packages.listPackages(clinicId, null),
        ]);
        if (!rows.length) return { error: "الخدمة غير موجودة أو غير متاحة في هذا الفرع" };
        const out = rows.map((s) => ({
          ...serviceForAgent(s, { withNotes: true }),
          savingsAvailable: savingsFlag(s, packages, branchId),
        }));
        if (ids.length === 1) return out[0];
        const missing = ids.filter((id) => !rows.some((s) => s.id === id));
        return {
          branchId,
          services: out,
          ...(missing.length && { notAvailableHere: missing }),
        };
      }
    ),
    jsonTool(
      {
        name: "list_service_providers",
        description:
          "من يقدّم خدمة أو أكثر من الفريق الطبي (أطباء، أخصائيون، فنيون، تمريض) وفي أي فروع، مع السعر الخاص بكل منهم إن اختلف — في استدعاء واحد. لعدة خدمات: mustProvideAll=true (الافتراضي) يعيد فقط من يقدّمها كلها. لسؤال «مين بيعمل الخدمة دي يوم كذا/بكرا/بعد الساعة كذا؟» مرّر date أو days أو timeFrom/timeTo: يُعاد فقط من يعمل في ذلك اليوم/الوقت ومعه ساعات عمله فيه (hours) — لا تحتاج get_doctor_working_hours لكل واحد. مرّر branchId لتعرف أيضاً savingsAvailable.",
        schema: z.object({
          serviceIds: z.array(z.string()).describe("خدمة أو أكثر من search_services"),
          mustProvideAll: z
            .boolean()
            .nullable()
            .describe("لعدة خدمات: true (الافتراضي) من يقدّمها كلها، false من يقدّم أياً منها"),
          branchId: z.string().nullable().describe("فقط من يعمل في هذا الفرع (اختياري)"),
          sex: z.enum(["MALE", "FEMALE"]).nullable().describe("FEMALE طبيبة / MALE طبيب (اختياري)"),
          ...dayFilterFields,
        }),
      },
      async (input) => {
        const ids = capIds(input.serviceIds, 10);
        if (!ids.length) return { error: "مرّر serviceIds" };
        let all = input.mustProvideAll !== false;
        const branchId = input.branchId ?? null;
        const lists = await Promise.all(ids.map((id) => Catalog.listServiceProviders(clinicId, id, branchId)));
        if (lists.every((l) => !l)) return { error: "الخدمة غير موجودة" };

        // Merge per practitioner: which of the asked services they provide, and at what price.
        type Provider = NonNullable<(typeof lists)[number]>[number];
        interface Merged {
          p: Provider;
          services: { serviceId: string; price: string | null; duration: string | null }[];
          /** Branch id → name, per provided service. */
          branchSets: Map<string, string>[];
        }
        const merged = new Map<string, Merged>();
        lists.forEach((list, k) => {
          for (const p of list ?? []) {
            const m = merged.get(p.doctorId) ?? { p, services: [], branchSets: [] };
            m.services.push({
              serviceId: ids[k],
              // null = the service's own price (search_services / get_service).
              price: p.priceOverride != null ? formatFee(p.priceOverride) : null,
              duration: durationText(p.durationMin),
            });
            m.branchSets.push(new Map(p.branches.map((b) => [b.id, b.name])));
            merged.set(p.doctorId, m);
          }
        });
        // "all": branches where every asked service is offered; "any": where any is.
        const branchesOf = (m: Merged, requireAll: boolean) => {
          const out = new Map<string, string>();
          for (const set of m.branchSets) {
            for (const [id, name] of set) {
              if (!requireAll || m.branchSets.every((x) => x.has(id))) out.set(id, name);
            }
          }
          return out;
        };
        const eligible = (requireAll: boolean) =>
          [...merged.values()].filter(
            (m) =>
              (!requireAll || m.services.length === ids.length) &&
              branchesOf(m, requireAll).size > 0 &&
              (!input.sex || m.p.sex === input.sex),
          );
        let providers = eligible(all);
        // Several alternatives passed (e.g. every laser area) and no one does
        // them all: unless "all" was asked explicitly, answer "any" instead of
        // making the agent call again.
        let fellBackToAny = false;
        if (all && !providers.length && ids.length > 1 && input.mustProvideAll == null) {
          all = false;
          fellBackToAny = true;
          providers = eligible(false);
        }

        // Day / hour filter: keep only who works then, with those hours.
        let hours: Map<string, ReturnType<typeof hoursEntry>[]> | null = null;
        let truncated = false;
        if (hasDayFilter(input) && providers.length) {
          const days = resolveDays(input);
          if ("error" in days) return days;
          truncated = days.truncated;
          const rows = await findSchedule({
            clinicId,
            doctorIds: providers.map((m) => m.p.doctorId),
            serviceIds: ids,
            serviceMatch: all ? "all" : "any",
            branchId,
            days,
          });
          hours = new Map();
          for (const r of rows) hours.set(r.doctorId, [...(hours.get(r.doctorId) ?? []), hoursEntry(r, days)]);
          providers = providers.filter((m) => hours!.has(m.p.doctorId));
        }

        let savingsAvailable: Record<string, ReturnType<typeof savingsFlag>> | undefined;
        if (branchId) {
          const [services, packages] = await Promise.all([
            Catalog.listPublicServices(clinicId, { ids, branchId }),
            Packages.listPackages(clinicId, null),
          ]);
          savingsAvailable = Object.fromEntries(services.map((s) => [s.id, savingsFlag(s, packages, branchId)]));
        }
        const one = ids.length === 1;
        return {
          ...(one ? { serviceId: ids[0] } : { serviceIds: ids }),
          ...(fellBackToAny && {
            matched: "any",
            note: "لا يوجد من يقدّم كل هذه الخدمات معاً — هذه قائمة من يقدّم أياً منها (services لكل واحد).",
          }),
          savingsAvailable: one ? savingsAvailable?.[ids[0]] : savingsAvailable,
          ...(truncated && { note: `تم الاقتصار على أول ${MAX_RANGE_DAYS} يوماً` }),
          providers: providers.map((m) => ({ ...m, branches: branchesOf(m, all) })).map(({ p, services, branches }) => ({
            doctorId: p.doctorId,
            name: practitionerName(p.fullName, p.title),
            title: doctorTitleLabel(p.title, p.sex),
            sex: doctorSexLabel(p.sex),
            specialty: p.specialty,
            ...(one
              ? { price: services[0].price, duration: services[0].duration }
              : { services }),
            branches: [...branches].map(([id, name]) => ({ branchId: id, branch: name })),
            ...(hours && { hours: hours.get(p.doctorId) }),
          })),
          ...(hours && providers.length === 0 && {
            note: "لا يوجد من يقدّم الخدمة في هذا اليوم/الوقت — جرّب يوماً آخر أو أزل مرشح الوقت.",
          }),
        };
      }
    ),
    jsonTool(
      {
        name: "get_service_savings",
        description:
          "تفاصيل العرض الساري والباقات المعروضة للبيع التي تشمل خدمة أو أكثر في فرع: الاسم والسعر والسعر بعد العرض والصلاحية والشروط. استدعها فقط عندما يريد المريض معرفة العروض أو الباقات لخدمات اختارها (لها savingsAvailable) — كلها في استدعاء واحد.",
        schema: z.object({
          serviceIds: z.array(z.string()).describe("خدمة أو أكثر"),
          branchId: z.string().nullable().describe("الفرع: العروض والباقات تختلف من فرع لآخر"),
        }),
      },
      async ({ serviceIds: given, branchId: givenBranch }) => {
        const ids = capIds(given, 10);
        if (!ids.length) return { error: "مرّر serviceIds" };
        const branch = await resolveBranch(givenBranch);
        if ("ask" in branch) return branch.ask;
        if ("error" in branch) return branch;
        const branchId = branch.branchId;
        const [services, packages] = await Promise.all([
          Catalog.listPublicServices(clinicId, { ids, branchId }),
          Packages.listPackages(clinicId, null),
        ]);
        if (!services.length) return { error: "الخدمة غير موجودة أو غير متاحة في هذا الفرع" };
        // A package covering several of the asked services is quoted once.
        const quoted = new Map<string, unknown>();
        const quote = async (p: Packages.PackageView) => {
          if (!quoted.has(p.id)) {
            const q = await Packages.quotePackage(clinicId, p.id, branchId);
            quoted.set(p.id, {
              packageId: p.id,
              name: p.name,
              price: formatFee(q.ok ? q.data.basePrice : p.price),
              offer:
                q.ok && q.data.offerLabel
                  ? {
                      label: q.data.offerLabel,
                      priceAfterOffer: formatFee(q.data.price),
                      bonusUnits: q.data.bonusUnits || undefined,
                    }
                  : null,
              validityDays: p.validityDays,
              description: p.description,
              terms: p.terms,
              agentNotes: p.agentNotes,
            });
            return quoted.get(p.id);
          }
          return { packageId: p.id, seeAbove: true };
        };
        const out = [];
        for (const service of services) {
          const pkgs = [];
          for (const p of packagesCovering(packages, service, branchId)) pkgs.push(await quote(p));
          out.push({
            serviceId: service.id,
            service: service.name,
            serviceOffer: serviceForAgent(service, { withNotes: false }).offer,
            packages: pkgs,
          });
        }
        return out.length === 1 ? { branchId, ...out[0] } : { branchId, services: out };
      }
    ),
    jsonTool(
      {
        name: "list_packages",
        description:
          "الباقات المدفوعة مقدماً المتاحة للشراء في فرع (مثل عدد نبضات أو جلسات بصلاحية محددة)، مع ما تشمله وسعرها في ذلك الفرع والعرض الساري والشروط. الباقة تُستخدم فقط في الفرع الذي تُشترى منه، وأسعارها وعروضها تختلف من فرع لآخر — مرّر branchId دائماً (بدونه تُعاد الفروع لتسأل المريض). اعرض الشروط (terms) قبل أن يطلب المريض شراء باقة.",
        schema: z.object({
          categoryId: z.string().nullable().describe("تصنيف الخدمات (اختياري)"),
          branchId: z.string().nullable().describe("الفرع الذي سيشتري منه ويستخدم فيه الباقة"),
        }),
      },
      async ({ categoryId, branchId: given }) => {
        const branch = await resolveBranch(given);
        if ("ask" in branch) return branch.ask;
        if ("error" in branch) return branch;
        const branchId = branch.branchId;
        const [packages, categories, services] = await Promise.all([
          Packages.listPackages(clinicId, null),
          listCategories(clinicId),
          prisma.service.findMany({ where: { clinicId }, select: { id: true, name: true } }),
        ]);
        const catName = new Map(categories.map((c) => [c.id, c.name]));
        const svcName = new Map(services.map((s) => [s.id, s.name]));
        const visible = packages.filter(
          (p) =>
            p.isActive &&
            (!categoryId || p.categoryId === categoryId) &&
            (!branchId || p.allBranches || p.branches.some((b) => b.branchId === branchId))
        );
        const out = [];
        for (const p of visible) {
          const quote = branchId ? await Packages.quotePackage(clinicId, p.id, branchId) : null;
          out.push({
            packageId: p.id,
            name: p.name,
            category: catName.get(p.categoryId) ?? null,
            includes: p.items.map((i) =>
              creditLineText(i, { category: (id) => catName.get(id), service: (id) => svcName.get(id) })
            ),
            price: formatFee(quote?.ok ? quote.data.basePrice : p.price),
            offer:
              quote?.ok && quote.data.offerLabel
                ? {
                    label: quote.data.offerLabel,
                    priceAfterOffer: formatFee(quote.data.price),
                    bonusUnits: quote.data.bonusUnits || undefined,
                  }
                : null,
            validityDays: p.validityDays,
            branches: p.allBranches ? "كل الفروع" : undefined,
            description: p.description,
            terms: p.terms,
            agentNotes: p.agentNotes,
          });
        }
        return { total: out.length, packages: out };
      }
    ),
  ];
}
