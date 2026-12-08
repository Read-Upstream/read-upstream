import type { Metadata } from "next";
import { HomeScreenSteps } from "@/components/HomeScreenSteps";

export const metadata: Metadata = {
  title: "Put Read Upstream on your home screen",
  description: "Save Read Upstream to your iPhone or Android home screen so it opens like an app.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <HomeScreenSteps />
    </div>
  );
}
