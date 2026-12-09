import type { Metadata } from "next";
import { ForgotForm } from "./ForgotForm";

export const metadata: Metadata = { title: "Forgot your password", robots: { index: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-title">Forgot your password?</h1>
      <p className="mt-2 text-fg-muted">Enter the email you signed up with. We&rsquo;ll send a link to choose a new one.</p>
      <div className="card mt-6 p-5">
        <ForgotForm />
      </div>
    </div>
  );
}
