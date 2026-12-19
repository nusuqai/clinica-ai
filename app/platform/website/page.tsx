import { Suspense } from "react";
import { ComponentsWorkspace } from "./_components/components-workspace";

export default function WebsiteComponentsPage() {
  return (
    <Suspense>
      <ComponentsWorkspace />
    </Suspense>
  );
}
