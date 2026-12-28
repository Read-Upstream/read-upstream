import type { ReactNode } from "react";
import { UpstreamNav } from "@/components/SubNav";

export default function FamilyLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <UpstreamNav />
      {children}
    </>
  );
}
