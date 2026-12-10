import { redirect } from "next/navigation";

export default function TestimonialsPage() {
  redirect("/dashboard?tab=form-submissions");
}
