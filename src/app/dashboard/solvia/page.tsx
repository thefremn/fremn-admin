import { redirect } from "next/navigation";

export default function SolviaPage() {
  redirect("/dashboard?tab=solvia-requests");
}
