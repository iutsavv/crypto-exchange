import { redirect } from "next/navigation";

/** Register page redirects to login page with register tab active */
export default function RegisterPage() {
  redirect("/login");
}
