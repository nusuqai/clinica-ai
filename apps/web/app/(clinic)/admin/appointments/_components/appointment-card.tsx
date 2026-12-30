"use client";

import { useDraggable } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import type { AdminAppointment } from "@clinica/core/server/services/appointments";
import { getAllowedTransitions } from "@clinica/core/lib/appointment-transitions";
import { formatSlotDate, formatSlotTime } from "@clinica/core/lib/slot-time";
import { Alert } from "@/components/ui/alert";
import DayOnlyTime from "@/components/appointments/day-only-time";
import CampaignBadge from "@/components/appointments/campaign-badge";

interface AppointmentCardProps {
  appointment: AdminAppointment;
  onOpenDetails: (appointment: AdminAppointment) => void;
}

export default function AppointmentCard({ appointment, onOpenDetails }: AppointmentCardProps) {
  const canMove = getAllowedTransitions(appointment.status).length > 0;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: appointment.id,
    disabled: !canMove,
  });

  // The card stays put while dragging (dimmed); the board's DragOverlay renders
  // the moving copy, so it isn't clipped by the column's scroll container.
  return (
    <div
      ref={setNodeRef}
      style={{ touchAction: "none" }}
      // A click (no drag — the sensor needs 6px of movement to start dragging)
      // opens the details popup.
      onClick={() => {
        if (!isDragging) onOpenDetails(appointment);
      }}
      className={[
        "cursor-pointer select-none rounded-xl border border-border bg-card p-3 font-sans shadow-sm",
        isDragging ? "opacity-40" : "opacity-100",
        canMove ? "active:cursor-grabbing" : "opacity-90",
      ].join(" ")}
      {...listeners}
      {...attributes}
    >
      <AppointmentCardContent appointment={appointment} canMove={canMove} />
    </div>
  );
}

/** The dragged copy shown in the board's DragOverlay. */
export function AppointmentCardOverlay({ appointment }: { appointment: AdminAppointment }) {
  return (
    <div className="cursor-grabbing select-none rounded-xl border border-border bg-card p-3 font-sans shadow-lg">
      <AppointmentCardContent appointment={appointment} canMove />
    </div>
  );
}

function AppointmentCardContent({
  appointment,
  canMove,
}: {
  appointment: AdminAppointment;
  canMove: boolean;
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-foreground">{appointment.patient.fullName}</p>
        {canMove && <GripVertical className="h-4 w-4 flex-shrink-0 text-muted-foreground" />}
      </div>

      <p className="mt-1 text-xs text-muted-foreground">
        {appointment.doctor.profile.fullName} · {appointment.doctor.specialty}
      </p>

      <p className="mt-2 text-xs text-muted-foreground">
        {appointment.slot
          ? formatSlotDate(appointment.slot.date)
          : appointment.bookingDate
            ? formatSlotDate(appointment.bookingDate)
            : "—"}
      </p>
      {appointment.slot ? (
        <p className="text-xs text-muted-foreground" dir="ltr">
          {formatSlotTime(appointment.slot.startTime)}
          {" – "}
          {formatSlotTime(appointment.slot.endTime)}
        </p>
      ) : appointment.dayOnly ? (
        <p className="text-xs text-muted-foreground">
          <DayOnlyTime time={appointment.scheduledTime} />
        </p>
      ) : appointment.orderNumber != null ? (
        <p className="text-xs text-muted-foreground">دور رقم {appointment.orderNumber}</p>
      ) : null}

      <CampaignBadge campaign={appointment.campaign} className="mt-2" />

      {appointment.cancellationReason && (
        <Alert
          variant="destructive"
          className="mt-2 line-clamp-2 block rounded-lg border-transparent px-2 py-1 text-xs text-red-600"
          title={appointment.cancellationReason}
        >
          {appointment.cancellationReason}
        </Alert>
      )}
    </>
  );
}
