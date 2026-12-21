"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateClinicDialog } from "@/app/platform/_components/clinic/create-clinic-dialog";

export default function NewClinicButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        عيادة جديدة
      </Button>
      <CreateClinicDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
