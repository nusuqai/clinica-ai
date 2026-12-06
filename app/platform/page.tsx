import { redirect } from "next/navigation";

// The clinics table is the console's home.
export default function PlatformHome() {
  redirect("/platform/clinics");
}
