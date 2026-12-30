"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Calendar, Clock, Stethoscope, MapPin, Phone, User, StickyNote } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { AppointmentStatus } from "@prisma/client";
import { appointmentsAfterAction, updateAppointmentStatusAction } from "@/server/actions/admin";
import type { AdminAppointment } from "@clinica/core/server/services/appointments";
import { upsertById, type Paginated } from "@clinica/core/lib/pagination";
import { canTransition } from "@clinica/core/lib/appointment-transitions";
import { APPOINTMENT_STATUS_LABELS } from "@clinica/core/lib/labels";
import { formatSlotDate, formatSlotTime } from "@clinica/core/lib/slot-time";
import { AppointmentStatusBadge } from "@/components/admin/status-badge";
import Modal from "@/components/admin/modal";
import { CancelReasonForm } from "@/components/appointments/cancel-reason-form";
import CompleteVisitDialog from "@/components/appointments/complete-visit-dialog";
import CampaignBadge from "@/components/appointments/campaign-badge";
import { Button } from "@/components/ui/button";
import BoardColumn from "./board-column";
import { Alert } from "@/components/ui/alert";
import { AppointmentCardOverlay } from "./appointment-card";
import DayOnlyTime from "@/components/appointments/day-only-time";

const STATUS_ORDER: AppointmentStatus[] = [
  AppointmentStatus.PENDING,
  AppointmentStatus.CONFIRMED,
  AppointmentStatus.COMPLETED,
  AppointmentStatus.CANCELLED,
  AppointmentStatus.NO_SHOW,
];

type ByStatus<T> = Record<AppointmentStatus, T>;

function byStatus<T>(fn: (status: AppointmentStatus) => T): ByStatus<T> {
  return Object.fromEntries(STATUS_ORDER.map((s) => [s, fn(s)])) as ByStatus<T>;
}

export interface BoardFilters {
  doctorId?: string;
  branchId?: string;
  patientQuery?: string;
  date?: string;
}

interface AppointmentBoardProps {
  /** First page of each column, already filtered on the server. */
  columns: ByStatus<Paginated<AdminAppointment>>;
  /** The filters those pages were rendered with (they live in the URL). */
  filters: BoardFilters;
}

export default function AppointmentBoard({
  columns: initialColumns,
  filters,
}: AppointmentBoardProps) {
  // Every loaded card, across columns; a card's column is its status.
  const [appointments, setAppointments] = useState(() =>
    STATUS_ORDER.flatMap((s) => initialColumns[s].items)
  );
  const [totals, setTotals] = useState(() => byStatus((s) => initialColumns[s].total));
  const [hasMore, setHasMore] = useState(() => byStatus((s) => initialColumns[s].hasMore));
  const [loading, setLoading] = useState(() => byStatus(() => false));
  const [loadError, setLoadError] = useState(() => byStatus(() => false));
  // Adopt fresh server data (new filters, or a booking made from the header).
  useEffect(() => {
    setAppointments(STATUS_ORDER.flatMap((s) => initialColumns[s].items));
    setTotals(byStatus((s) => initialColumns[s].total));
    setHasMore(byStatus((s) => initialColumns[s].hasMore));
    setLoadError(byStatus(() => false));
  }, [initialColumns]);
  const [pendingCancelId, setPendingCancelId] = useState<string | null>(null);
  const [pendingCompleteId, setPendingCompleteId] = useState<string | null>(null);
  const [detailsAppt, setDetailsAppt] = useState<AdminAppointment | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const columns = useMemo(() => {
    const grouped = byStatus<AdminAppointment[]>(() => []);
    for (const appt of appointments) grouped[appt.status].push(appt);
    return grouped;
  }, [appointments]);

  // Next cards of one column: the rows after the ones it shows now. An offset
  // (not a page number) stays right while cards are dragged in and out.
  async function loadMore(status: AppointmentStatus) {
    if (loading[status] || !hasMore[status]) return;
    setLoading((m) => ({ ...m, [status]: true }));
    setLoadError((m) => ({ ...m, [status]: false }));
    try {
      const next = await appointmentsAfterAction({ ...filters, status }, columns[status].length);
      setAppointments((prev) => upsertById(prev, next.items));
      setTotals((m) => ({ ...m, [status]: next.total }));
      setHasMore((m) => ({ ...m, [status]: next.hasMore }));
    } catch {
      setLoadError((m) => ({ ...m, [status]: true }));
    } finally {
      setLoading((m) => ({ ...m, [status]: false }));
    }
  }

  function applyStatus(
    id: string,
    from: AppointmentStatus,
    status: AppointmentStatus,
    cancellationReason?: string
  ) {
    // Column counts are server totals; keep them in step with the move.
    setTotals((m) => ({ ...m, [from]: m[from] - 1, [status]: m[status] + 1 }));
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              status,
              cancellationReason:
                status === AppointmentStatus.CANCELLED
                  ? (cancellationReason ?? null)
                  : a.cancellationReason,
            }
          : a
      )
    );
  }

  function commitStatus(
    id: string,
    previousStatus: AppointmentStatus,
    status: AppointmentStatus,
    reason?: string
  ) {
    startTransition(async () => {
      const res = await updateAppointmentStatusAction(id, status, reason);
      if (res?.error) {
        // Revert the optimistic move and surface the validation error.
        applyStatus(id, status, previousStatus);
        toast.error(res.error);
      }
    });
  }

  function handleDragStart(event: DragStartEvent) {
    setDraggingId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setDraggingId(null);
    const { active, over } = event;
    if (!over) return;

    const appointment = appointments.find((a) => a.id === active.id);
    if (!appointment) return;

    const newStatus = over.id as AppointmentStatus;
    if (newStatus === appointment.status) return;
    if (!canTransition(appointment.status, newStatus)) {
      toast.error(
        `لا يمكن نقل الموعد من "${APPOINTMENT_STATUS_LABELS[appointment.status]}" إلى "${APPOINTMENT_STATUS_LABELS[newStatus]}".`
      );
      return;
    }

    if (newStatus === AppointmentStatus.CANCELLED) {
      setPendingCancelId(appointment.id);
      return;
    }
    // Completing records what was actually done (units, final prices, packages).
    if (newStatus === AppointmentStatus.COMPLETED) {
      setPendingCompleteId(appointment.id);
      return;
    }

    const previousStatus = appointment.status;
    applyStatus(appointment.id, previousStatus, newStatus);
    commitStatus(appointment.id, previousStatus, newStatus);
  }

  function confirmCancel(reason: string) {
    if (!pendingCancelId) return;
    const appointment = appointments.find((a) => a.id === pendingCancelId);
    if (!appointment) return;

    const previousStatus = appointment.status;
    applyStatus(appointment.id, previousStatus, AppointmentStatus.CANCELLED, reason);
    commitStatus(appointment.id, previousStatus, AppointmentStatus.CANCELLED, reason);
    setPendingCancelId(null);
  }

  const draggingCard = draggingId ? appointments.find((a) => a.id === draggingId) : null;

  return (
    <>
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDraggingId(null)}
      >
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUS_ORDER.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              label={APPOINTMENT_STATUS_LABELS[status]}
              appointments={columns[status]}
              total={totals[status]}
              hasMore={hasMore[status]}
              loading={loading[status]}
              error={loadError[status]}
              onLoadMore={() => loadMore(status)}
              onOpenDetails={setDetailsAppt}
            />
          ))}
        </div>
        <DragOverlay>
          {draggingCard && <AppointmentCardOverlay appointment={draggingCard} />}
        </DragOverlay>
      </DndContext>

      <CompleteVisitDialog
        appointmentId={pendingCompleteId}
        open={pendingCompleteId !== null}
        onClose={() => setPendingCompleteId(null)}
        onCompleted={() => {
          const appt = appointments.find((x) => x.id === pendingCompleteId);
          if (appt) applyStatus(appt.id, appt.status, AppointmentStatus.COMPLETED);
        }}
      />

      <Modal
        open={pendingCancelId !== null}
        onClose={() => setPendingCancelId(null)}
        title="إلغاء الموعد"
        width="max-w-md"
      >
        <CancelReasonForm
          prompt="الرجاء إدخال سبب إلغاء هذا الموعد."
          required
          onConfirm={confirmCancel}
          onBack={() => setPendingCancelId(null)}
        />
      </Modal>

      <Modal
        open={detailsAppt !== null}
        onClose={() => setDetailsAppt(null)}
        title="تفاصيل الموعد"
        width="max-w-md"
      >
        {detailsAppt && (
          <div className="space-y-4 font-sans">
            <div className="flex items-center justify-between">
              <span className="text-lg font-semibold text-foreground">
                {detailsAppt.patient.fullName}
              </span>
              <AppointmentStatusBadge status={detailsAppt.status} />
            </div>

            <div className="space-y-3 text-sm">
              <DetailRow icon={User} label="المريض">
                {detailsAppt.patient.fullName}
              </DetailRow>
              {detailsAppt.patient.phone && (
                <DetailRow icon={Phone} label="هاتف المريض">
                  <span dir="ltr">{detailsAppt.patient.phone}</span>
                </DetailRow>
              )}
              <DetailRow icon={Stethoscope} label="الطبيب">
                {detailsAppt.doctor.profile.fullName}
                {detailsAppt.doctor.specialty ? ` · ${detailsAppt.doctor.specialty}` : ""}
              </DetailRow>
              <DetailRow icon={MapPin} label="الفرع">
                {detailsAppt.branch?.name ?? "—"}
              </DetailRow>
              <DetailRow icon={Calendar} label="التاريخ">
                {detailsAppt.slot
                  ? formatSlotDate(detailsAppt.slot.date)
                  : detailsAppt.bookingDate
                    ? formatSlotDate(detailsAppt.bookingDate)
                    : "—"}
              </DetailRow>
              <DetailRow
                icon={Clock}
                label={detailsAppt.slot || detailsAppt.dayOnly ? "الوقت" : "الدور"}
              >
                {detailsAppt.dayOnly ? (
                  <DayOnlyTime time={detailsAppt.scheduledTime} />
                ) : detailsAppt.slot ? (
                  <span dir="ltr">
                    {formatSlotTime(detailsAppt.slot.startTime)} –{" "}
                    {formatSlotTime(detailsAppt.slot.endTime)}
                  </span>
                ) : detailsAppt.orderNumber != null ? (
                  <span>دور رقم {detailsAppt.orderNumber}</span>
                ) : (
                  "—"
                )}
              </DetailRow>
              {detailsAppt.patientNotes && (
                <DetailRow icon={StickyNote} label="ملاحظات المريض">
                  {detailsAppt.patientNotes}
                </DetailRow>
              )}
              {detailsAppt.doctorNotes && (
                <DetailRow icon={StickyNote} label="ملاحظات الطبيب">
                  {detailsAppt.doctorNotes}
                </DetailRow>
              )}
              {detailsAppt.cancellationReason && (
                <Alert variant="destructive" className="block px-3 py-2">
                  <span className="font-medium">سبب الإلغاء: </span>
                  {detailsAppt.cancellationReason}
                </Alert>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
              <p className="text-xs text-muted-foreground">
                تم الحجز في {formatSlotDate(detailsAppt.createdAt)}
              </p>
              <CampaignBadge
                campaign={detailsAppt.campaign}
                href={
                  detailsAppt.campaign ? `/admin/campaigns/${detailsAppt.campaign.id}` : undefined
                }
              />
            </div>

            <Button asChild className="flex h-auto w-full gap-1.5 rounded-xl px-4 py-2.5 text-sm">
              <Link href={`/admin/appointments/${detailsAppt.id}`}>فتح صفحة الموعد الكاملة</Link>
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-foreground">{children}</p>
      </div>
    </div>
  );
}
