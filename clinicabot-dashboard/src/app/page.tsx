import { redirect } from "next/navigation";

/**
 * Root page — redirects to the dashboard.
 * Later this will be a login/landing page.
 */
export default function Home() {
  redirect("/dashboard");
}
