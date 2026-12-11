import type { Metadata } from "next";
import { ForgotForm } from "./ForgotForm";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = { title: "Forgot your password", robots: { index: false } };

export default function Page() {
  return (
    <div className="page page-form py-12">
      <PageTitle title="Forgot your password?">
        <p className="mt-2 text-fg-muted">Enter the email you signed up with. We&rsquo;ll send a link to choose a new one.</p>
      </PageTitle>
      <div className="card p-5">
        <ForgotForm />
      </div>
    </div>
  );
}
