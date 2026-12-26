"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus, Pencil } from "lucide-react";
import Modal from "@/components/admin/modal";
import RecordForm from "@/components/medical/record-form";
import { Button } from "@/components/ui/button";
import { createRecordAction, updateRecordAction } from "@/server/actions/treatments";
import type { TreatmentRecordView } from "@clinica/core/server/services/treatments";

// The clinical-record write surface ON the appointment detail page — always
// scoped to THIS visit (unlike AdminRecordModal, which makes the admin pick a
// completed visit from a list). The API decides what the viewer may write: a doctor
// their own appointment's record, the clinic's team a COMPLETED appointment's.
// The existing record (if any) is passed in from the page fetch, so there is no
// load-on-open round-trip.

interface AppointmentRecordModalProps {
  appointmentId: string;
  patientName: string;
  defaultVisitDate: Date | string | null;
  record: TreatmentRecordView | null;
}

export default function AppointmentRecordModal({
  appointmentId,
  patientName,
  defaultVisitDate,
  record,
}: AppointmentRecordModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const hasRecord = record !== null;

  return (
    <>
      <Button variant={hasRecord ? "outline" : "default"} onClick={() => setOpen(true)}>
        {hasRecord ? <Pencil /> : <FilePlus />}
        {hasRecord ? "تعديل السجل العلاجي" : "إضافة سجل علاجي"}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`السجل العلاجي — ${patientName}`}
        width="max-w-3xl"
      >
        <RecordForm
          key={record?.id ?? "new"}
          initial={record}
          defaultVisitDate={defaultVisitDate}
          onCancel={() => setOpen(false)}
          onSubmit={async (values) => {
            const res = record
              ? await updateRecordAction(record.id, values)
              : await createRecordAction(appointmentId, values);
            if (res?.error) return { error: res.error };
            setOpen(false);
            router.refresh();
          }}
        />
      </Modal>
    </>
  );
}
