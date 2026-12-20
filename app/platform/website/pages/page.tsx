import { Suspense } from "react";
import { PagesWorkspace } from "../_components/pages-workspace";

export default function WebsitePagesPage() {
  return (
    <Suspense>
      <PagesWorkspace />
    </Suspense>
  );
}
