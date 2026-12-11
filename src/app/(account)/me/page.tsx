import { redirect } from "next/navigation";
import { requireAccount } from "./account";

export const dynamic = "force-dynamic";

/** /me opens My Account on its first tab: Organizer for organizers, My Book Clubs for everyone else. */
export default async function Me({ searchParams }: PageProps<"/me">) {
  const { organizer } = await requireAccount("/me");
  const { error } = await searchParams;
  // Old links back from connecting an app carried ?error= to /me#connected-apps; that's Settings now.
  if (typeof error === "string") redirect(`/me/settings?error=${encodeURIComponent(error)}#connected-apps`);
  redirect(organizer ? "/organizer" : "/me/clubs");
}
