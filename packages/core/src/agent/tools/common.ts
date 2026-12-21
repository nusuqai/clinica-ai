import "#server-only";
import { z } from "zod";
import type { DynamicStructuredTool } from "@langchain/core/tools";
import * as DoctorService from "../../server/services/doctors";
import * as BranchService from "../../server/services/branches";
import * as QueueService from "../../server/services/queue";
import { getClinicInfo } from "../../server/services/clinicInfo";
import { listSpecialties } from "../../server/services/specialties";
import { expectedTimeAfter } from "../../lib/availability/queue-time";
import { DAY_ONLY_PATIENT_NOTE_AR, modeTag } from "../../lib/availability/modes";
import { pageRequest } from "../../lib/pagination";
import { doctorSexLabel, doctorTitleLabel } from "../../lib/doctor-title";
import { serviceNamesByDoctor } from "../../server/services/catalog";
import { lengthWith, serviceFit, visitMinutes } from "../../server/services/booking";
import {
  jsonTool,
  timeStr,
  LIST_HINT,
  pageField,
  pageInfo,
  showAllField,
  shouldAskForFilter,
  askForFilter,
  type FilterChoice,
  capIds,
  idListField,
} from "./shared";
import {
  DAY_LABELS_AR,
  MAX_RANGE_DAYS,
  dayFilterFields,
  dowOf,
  findSchedule,
  groupByDoctor,
  hoursEntry,
  resolveDays,
  slotHHMM,
  todayYmd,
  type ResolvedDays,
} from "./schedule";



const DOCTORS_PAGE_SIZE = 20;
/** Most doctors one schedule call covers. */
const MAX_DOCTORS = 30;
/** Most (doctor, day) availability checks one call runs. */
const MAX_DAY_CHECKS = 40;
/** Open days returned for firstAvailable. */
const FIRST_AVAILABLE = 3;
/** Start times listed per day when several days/doctors come back. */
const SLOTS_PER_DAY = 12;

/** Tools available to every caller, including unknown WhatsApp contacts. */
export function commonTools(clinicId: string): DynamicStructuredTool[] {
  /** One page of the clinic's active doctors, filtered in the database. */
  async function findDoctors(
    filters: DoctorService.DoctorFilters,
    page: number | null,
  ) {
    const [doctors, branches] = await Promise.all([
      DoctorService.listDoctorsPage(
        clinicId,
        { ...filters, status: "active" },
        pageRequest(page ?? 1, DOCTORS_PAGE_SIZE),
      ),
      BranchService.listBranches(clinicId, { activeOnly: true }),
    ]);
    const branchName = new Map(branches.map((b) => [b.id, b.name]));
    const servicesOf = await serviceNamesByDoctor(doctors.items.map((d) => d.id));
    return {
      ...pageInfo(doctors),
      doctors: doctors.items.map((d) => ({
        id: d.id,
        name: d.profile.fullName,
        title: doctorTitleLabel(d.title, d.sex),
        // Authoritative gender — the name alone can mislead.
        sex: doctorSexLabel(d.sex),
        specialty: d.specialty,
        specialtyId: d.specialtyId,
        branches: d.branchIds
          .map((id) => branchName.get(id))
          .filter((n): n is string => !!n),
        qualifications: d.qualifications,
        expertiseAreas: d.expertiseAreas,
        // What they provide — prices are per service (search_services / get_service).
        services: servicesOf.get(d.id) ?? [],
        yearsOfExperience: d.yearsOfExperience,
        acceptsChildren: d.acceptsChildren,
        requiresAdvanceBooking: d.requiresAdvanceBooking,
        bio: d.bio,
      })),
    };
  }

  /** The clinic's specialties that have doctors, as choices to narrow a doctor list. */
  async function specialtyChoices(): Promise<FilterChoice[]> {
    const specialties = await listSpecialties(clinicId);
    return specialties
      .filter((s) => s._count.doctors > 0)
      .map((s) => ({ label: s.name, args: { specialtyId: s.id }, count: s._count.doctors }));
  }

  /**
   * What one doctor has open on one day, filtered to the asked branch and
   * hours: free start times on a slot day, or the queue state on an
   * order / arrival / day-only day.
   */
  async function dayAvailability(p: {
    doctorId: string;
    doctorName: string;
    date: string;
    serviceIds: string[];
    branchId?: string | null;
    days: ResolvedDays;
  }) {
    const { doctorId, doctorName, date } = p;
    const serviceIds = p.serviceIds.length ? p.serviceIds : null;
    const visitLength = await visitMinutes(doctorId, serviceIds);

    // Queue day (order / arrival / day-only): remaining capacity + live position
    // instead of fixed slots. Book via book_order_appointment (no slotId).
    const orderInfo = await QueueService.getOrderBookingInfo(doctorId, new Date(date), p.branchId);
    if (orderInfo) {
      const tag = modeTag(orderInfo.mode);
      // Arrival-priority and day-only promise no number / expected time.
      const arrival = tag !== "order";
      const fit = await serviceFit(doctorId, serviceIds);
      const need = lengthWith(visitLength, orderInfo.estimatedDurationMin ?? 15);
      const fitsServices = !fit || fit(orderInfo.ruleId, orderInfo.branchId);
      const fitsTime =
        orderInfo.remainingMinutes == null || need == null || orderInfo.remainingMinutes >= need;
      return {
        doctorId,
        doctorName,
        date,
        // "arrival" (أسبقية الحضور): the patient reserves and gets a number on
        // arrival. "day" (حجز يوم فقط): the team calls to set the exact time.
        mode: tag,
        ...(tag === "day" && { note: DAY_ONLY_PATIENT_NOTE_AR }),
        branchId: orderInfo.branchId,
        available: orderInfo.available && fitsServices && fitsTime,
        ...(!fitsServices && { reason: "الخدمات المطلوبة غير متاحة مع الطبيب في هذا اليوم" }),
        ...(fitsServices && !fitsTime && { reason: "لا يتسع وقت هذا اليوم لمدة الخدمات المطلوبة" }),
        visitMinutes: need,
        dailyCap: orderInfo.dailyCap,
        booked: orderInfo.booked,
        remaining: orderInfo.remaining,
        currentOrder: !arrival && orderInfo.trackCurrentOrder ? orderInfo.currentOrder : null,
        estimatedDurationMin: orderInfo.estimatedDurationMin,
        nextOrderNumber: arrival ? null : orderInfo.booked + 1,
        remainingMinutes: orderInfo.remainingMinutes,
        expectedTime: arrival ? null : expectedTimeAfter(orderInfo.sessionStart, orderInfo.bookedMinutes),
        slots: undefined as undefined | { id: string; startTime: string; endTime: string; label: string; branchId: string | null; branch: string | null }[],
      };
    }

    const slots = (
      await DoctorService.getAvailableSlotsForBooking(
        doctorId,
        new Date(date),
        p.branchId ? [p.branchId] : undefined,
        { serviceIds },
      )
    ).filter((s) => {
      const t = slotHHMM(s.startTime);
      return (!p.days.timeFrom || t >= p.days.timeFrom) && (!p.days.timeTo || t < p.days.timeTo);
    });
    return {
      doctorId,
      doctorName,
      date,
      mode: "slot" as const,
      available: slots.length > 0,
      slots: slots.map((s) => ({
        id: s.id,
        startTime: s.startTime.toISOString(),
        endTime: s.endTime.toISOString(),
        label: timeStr(s.startTime),
        branchId: s.branchId,
        branch: s.branch?.name ?? null,
      })),
    };
  }

  return [
    jsonTool(
      {
        name: "get_current_datetime",
        description:
          'احصل على التاريخ والوقت الحالي. استخدمه دائماً قبل حساب مواعيد نسبية مثل "غداً" أو "بعد أسبوع".',
        schema: z.object({}),
      },
      async () => {
        const now = new Date();
        return {
          isoDate: now.toISOString().slice(0, 10),
          isoDateTime: now.toISOString(),
          arabic: now.toLocaleString("ar-EG", {
            dateStyle: "full",
            timeStyle: "short",
          }),
          weekday: now.toLocaleDateString("en-US", { weekday: "long" }),
        };
      },
    ),
    jsonTool(
      {
        name: "list_doctors",
        description: `اعرض أطباء العيادة ومقدمي الخدمة (٢٠ في الصفحة). اجمع كل المرشحات المعروفة في استدعاء واحد: الاسم (query)، التخصص (specialtyId أو نص specialty)، الفرع، الخدمة (serviceId: من يقدّمها)، الجنس (sex: FEMALE لـ«دكتورة»)، ومن يكشف على الأطفال. لمعرفة من يعمل في يوم/ساعة معيّنة استخدم get_doctor_working_hours بمرشحاتها بدلاً من هذه. عند طلب «الأطباء» دون تحديد تُعيد الأداة التخصصات كخيارات. ${LIST_HINT}`,
        schema: z.object({
          query: z.string().nullable().describe("اسم الطبيب أو جزء منه (اختياري)"),
          specialtyId: z.string().nullable().describe("معرّف التخصص من list_specialties (اختياري)"),
          specialty: z.string().nullable().describe("نص التخصص (مثل جلدية) إن لم يُعرف المعرّف"),
          branchId: z.string().nullable().describe("معرّف الفرع من list_branches (اختياري)"),
          serviceId: z.string().nullable().describe("فقط من يقدّم هذه الخدمة (اختياري)"),
          sex: z.enum(["MALE", "FEMALE"]).nullable().describe("FEMALE طبيبة / MALE طبيب (اختياري)"),
          acceptsChildren: z.boolean().nullable().describe("true لمن يكشف على الأطفال فقط (اختياري)"),
          showAll: showAllField,
          page: pageField,
        }),
      },
      async (input) => {
        const { query, specialtyId, specialty, branchId, serviceId, sex, acceptsChildren } = input;
        const result = await findDoctors(
          {
            query: query ?? undefined,
            specialtyId: specialtyId ?? undefined,
            specialtyName: specialtyId ? undefined : (specialty ?? undefined),
            branchId: branchId ?? undefined,
            serviceId: serviceId ?? undefined,
            sex: sex ?? undefined,
            acceptsChildren: acceptsChildren ?? undefined,
          },
          input.page,
        );
        const filtered = !!(
          query ||
          specialtyId ||
          specialty?.trim() ||
          branchId ||
          serviceId ||
          sex ||
          acceptsChildren != null
        );
        if (shouldAskForFilter(filtered, input, result.total)) {
          return askForFilter(result.total, "ما التخصص الذي تحتاجه؟", await specialtyChoices());
        }
        return result;
      },
    ),
    jsonTool(
      {
        name: "list_specialties",
        description:
          "اعرض قائمة تخصصات العيادة المتاحة مع معرّف كل تخصص وعدد الأطباء فيه. استخدمها لمعرفة التخصصات الموجودة قبل البحث عن طبيب.",
        schema: z.object({}),
      },
      async () => {
        const specialties = await listSpecialties(clinicId);
        return {
          specialties: specialties.map((s) => ({
            id: s.id,
            name: s.name,
            doctors: s._count.doctors,
          })),
        };
      },
    ),
    jsonTool(
      {
        name: "get_doctor_working_hours",
        description:
          "مواعيد العمل الأسبوعية الثابتة (اليوم، من–إلى، الفرع، نظام الحجز mode) لطبيب أو أكثر أو لكل من يطابق المرشحات — في استدعاء واحد مجمّعة حسب الطبيب. لا تستدعها مرة لكل طبيب: لسؤال مثل «مين موجود بكرا في فرع طنطا؟» مرّر date وbranchId بدون doctorId، و«مين بيعمل ليزر يوم السبت بعد ٥؟» مرّر serviceIds وdays=[\"SAT\"] وtimeFrom=17:00. مع date أو dateFrom/dateTo تُعاد التواريخ المطابقة لكل يوم (dates). استخدمها قبل get_doctor_availability ليختار المريض يوماً يعمل فيه الطبيب فعلاً.",
        schema: z.object({
          doctorIds: idListField.describe("طبيب أو أكثر (اتركه فارغاً للبحث في كل الأطباء)"),
          serviceIds: idListField.describe("فقط الأيام/الفروع التي تُقدَّم فيها هذه الخدمات كلها"),
          specialtyId: z.string().nullable().describe("التخصص (اختياري)"),
          branchId: z.string().nullable().describe("الفرع (اختياري)"),
          sex: z.enum(["MALE", "FEMALE"]).nullable().describe("FEMALE طبيبة / MALE طبيب (اختياري)"),
          ...dayFilterFields,
        }),
      },
      async (input) => {
        const days = resolveDays(input);
        if ("error" in days) return days;
        const doctorIds = capIds(input.doctorIds, MAX_DOCTORS);
        const rows = await findSchedule({
          clinicId,
          doctorIds,
          serviceIds: capIds(input.serviceIds, 10),
          specialtyId: input.specialtyId,
          branchId: input.branchId,
          sex: input.sex,
          days,
        });
        const groups = groupByDoctor(rows);
        if (groups.length === 0 && doctorIds.length === 1) {
          const doctor = await DoctorService.getDoctor(doctorIds[0], clinicId);
          if (!doctor) return { error: "الطبيب غير موجود" };
        }
        return {
          ...(days.truncated && { note: `تم الاقتصار على أول ${MAX_RANGE_DAYS} يوماً` }),
          total: groups.length,
          doctors: groups.slice(0, MAX_DOCTORS).map((g) => ({
            doctorId: g.doctorId,
            doctorName: g.doctorName,
            title: doctorTitleLabel(g.title, g.sex),
            sex: doctorSexLabel(g.sex),
            workingHours: g.rows.map((r) => hoursEntry(r, days)),
          })),
          ...(groups.length > MAX_DOCTORS && {
            hasMore: true,
            note: "النتائج كثيرة — أضف مرشحاً (فرع، خدمة، يوم، تخصص).",
          }),
          ...(groups.length === 0 && {
            note: "لا يوجد من يطابق هذه المرشحات — جرّب يوماً أو فرعاً أو وقتاً آخر.",
          }),
        };
      },
    ),
    jsonTool(
      {
        name: "get_doctor_availability",
        description:
          "الأوقات المتاحة فعلياً للحجز. مرّر serviceIds دائماً عند الحجز: تُعاد فقط أوقات البدء التي تتسع لمدة كل الخدمات. يمكن في استدعاء واحد: طبيب أو أكثر (doctorIds)، أو بدون طبيب فيُبحث في كل من يقدّم الخدمات؛ يوم (date) أو فترة (dateFrom/dateTo حتى ١٤ يوماً)؛ وساعات (timeFrom/timeTo) وفرع. لسؤال «أقرب ميعاد؟» أو «أقدر أروح إمتى؟» مرّر firstAvailable=true (بدون تاريخ = الأسبوعين القادمين) فتُعاد أقرب الأيام المتاحة. لكل نتيجة mode: slot (اختر slotId من slots) أو order/arrival/day (لا أوقات ثابتة؛ احجز اليوم بـ book_order_appointment).",
        schema: z.object({
          doctorIds: idListField.describe("طبيب أو أكثر (فارغ = كل من يقدّم serviceIds)"),
          serviceIds: idListField.describe("الخدمات المطلوبة في الموعد"),
          specialtyId: z.string().nullable().describe("التخصص (اختياري)"),
          branchId: z.string().nullable().describe("الفرع (اختياري)"),
          firstAvailable: z
            .boolean()
            .nullable()
            .describe("true لإرجاع أقرب الأيام المتاحة فقط"),
          ...dayFilterFields,
        }),
      },
      async (input) => {
        const doctorIds = capIds(input.doctorIds, MAX_DOCTORS);
        const serviceIds = capIds(input.serviceIds, 10);
        if (!doctorIds.length && !serviceIds.length && !input.specialtyId) {
          return { error: "حدّد الطبيب (doctorIds) أو الخدمة (serviceIds) أو التخصص" };
        }
        const days = resolveDays(input, {
          defaultDays: input.firstAvailable ? MAX_RANGE_DAYS : undefined,
        });
        if ("error" in days) return days;
        if (!days.dates) {
          return { error: "حدّد التاريخ (date) أو فترة (dateFrom/dateTo)، أو مرّر firstAvailable=true" };
        }
        const today = todayYmd();
        const dates = days.dates.filter((d) => d >= today);
        const rows = await findSchedule({
          clinicId,
          doctorIds,
          serviceIds,
          specialtyId: input.specialtyId,
          branchId: input.branchId,
          days: { ...days, dates },
        });
        // One (doctor, date) pair per working day; queue rules resolve by day,
        // so several rules on the same day collapse into one check.
        const pairs = new Map<string, { doctorId: string; date: string }>();
        for (const date of dates) {
          for (const r of rows) {
            if (r.dayOfWeek === dowOf(date)) pairs.set(`${date}|${r.doctorId}`, { doctorId: r.doctorId, date });
          }
        }
        const todo = [...pairs.values()].slice(0, MAX_DAY_CHECKS);
        const single = doctorIds.length === 1 && !!input.date && !input.firstAvailable;
        if (todo.length === 0) {
          if (single) {
            const doctor = await DoctorService.getDoctor(doctorIds[0], clinicId);
            if (!doctor) return { error: "الطبيب غير موجود" };
            return { doctorId: doctor.id, doctorName: doctor.profile.fullName, date: input.date, mode: "slot", slots: [] };
          }
          return { results: [], note: "لا يوجد من يعمل في هذه الأيام/الساعات بهذه المرشحات." };
        }
        const names = new Map(rows.map((r) => [r.doctorId, r.doctorName]));
        const check = (p: { doctorId: string; date: string }) =>
          dayAvailability({ ...p, doctorName: names.get(p.doctorId) ?? "", serviceIds, branchId: input.branchId, days });

        if (single) return check(todo[0]);

        const results: Awaited<ReturnType<typeof check>>[] = [];
        let checked = 0;
        if (input.firstAvailable) {
          // In date order, a few at a time, until enough open days are found.
          for (let i = 0; i < todo.length && results.length < FIRST_AVAILABLE; i += 4) {
            const batch = await Promise.all(todo.slice(i, i + 4).map(check));
            checked += batch.length;
            results.push(...batch.filter((r) => r.available));
          }
        } else {
          results.push(...(await Promise.all(todo.map(check))).filter((r) => r.available));
          checked = todo.length;
        }
        // Only worth saying when the cap cut the search short of an answer.
        const cut = pairs.size > todo.length && checked === todo.length;
        return {
          checked,
          ...(cut && { note: "تم فحص جزء من الأيام فقط — ضيّق الفترة أو حدّد الطبيب." }),
          results: results.slice(0, input.firstAvailable ? FIRST_AVAILABLE : undefined).map((r) => ({
            ...r,
            ...(Array.isArray(r.slots) && r.slots.length > SLOTS_PER_DAY && {
              slots: r.slots.slice(0, SLOTS_PER_DAY),
              moreSlots: r.slots.length - SLOTS_PER_DAY,
            }),
          })),
          ...(results.length === 0 && { note: "لا توجد مواعيد متاحة في هذه الأيام/الساعات." }),
        };
      },
    ),
    jsonTool(
      {
        name: "get_clinic_info",
        description:
          "اعرض معلومات العيادة العامة: نبذة، وأرقام الهواتف العامة، وحسابات التواصل الاجتماعي.",
        schema: z.object({}),
      },
      async () => {
        const info = await getClinicInfo(clinicId);
        if (!info) return { error: "العيادة غير موجودة" };
        return {
          name: info.name,
          description: info.description,
          phones: info.phones.map((p) => ({
            number: p.number,
            type: p.type,
            label: p.label,
            isPrimary: p.isPrimary,
          })),
          socials: info.socials.map((s) => ({ platform: s.platform, url: s.url })),
        };
      },
    ),
    jsonTool(
      {
        name: "list_branches",
        description:
          "اعرض فروع العيادة مع العنوان ورقم الهاتف الأساسي وتوفّر موقف السيارات.",
        schema: z.object({}),
      },
      async () => {
        const branches = await BranchService.listBranches(clinicId, {
          activeOnly: true,
        });
        return {
          branches: branches.map((b) => ({
            id: b.id,
            name: b.name,
            isMain: b.isMain,
            address: b.address,
            primaryPhone:
              b.phones.find((p) => p.isPrimary)?.number ??
              b.phones[0]?.number ??
              null,
            hasParking: b.hasParking,
            nearestLandmark: b.nearestLandmark,
          })),
        };
      },
    ),
    jsonTool(
      {
        name: "get_branch_info",
        description:
          "اعرض تفاصيل فرع محدّد: العنوان ورابط الخريطة والهواتف وساعات العمل وأيام العطلة والموقف وأقرب معلم وكيفية الوصول.",
        schema: z.object({ branchId: z.string() }),
      },
      async ({ branchId }) => {
        const b = await BranchService.getBranch(branchId, clinicId);
        if (!b) return { error: "الفرع غير موجود" };
        return {
          id: b.id,
          name: b.name,
          isMain: b.isMain,
          address: b.address,
          mapsUrl: b.mapsUrl,
          phones: b.phones.map((p) => ({
            number: p.number,
            type: p.type,
            label: p.label,
            isPrimary: p.isPrimary,
          })),
          workingHours: b.hours.map((h) => ({
            day: DAY_LABELS_AR[h.dayOfWeek] ?? h.dayOfWeek,
            isClosed: h.isClosed,
            from: h.openTime,
            to: h.closeTime,
          })),
          hasParking: b.hasParking,
          parkingInfo: b.parkingInfo,
          nearestLandmark: b.nearestLandmark,
          directions: b.directions,
        };
      },
    ),
  ];
}
