import { redirect } from "next/navigation";

export default function LeadsPage() {
  redirect("/dashboard?tab=form-submissions");
}
