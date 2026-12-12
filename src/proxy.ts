import { NextResponse, type NextRequest } from "next/server";
import { movedPath } from "@/lib/club-address";
import { movedClubs } from "@/lib/club-moves";

/**
 * Old club addresses redirect for good to where the club lives now (Jordan, 12 Dec), keeping the rest of the path and
 * the query string: /c/bentonville-readers/organize?k=... -> /c/bentonville-man-book-club/organize?k=... Invite,
 * meeting, calendar, share and organizer links already sent keep working.
 */
export async function proxy(request: NextRequest) {
  const to = movedPath(request.nextUrl.pathname, await movedClubs());
  if (!to) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = to;
  return NextResponse.redirect(url, 308);
}

export const config = {
  matcher: ["/c/:slug/:path*", "/api/v1/clubs/:slug/:path*"],
};
