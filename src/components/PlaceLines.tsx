import { PinIcon } from "@/components/ClubIcons";
import { placeName } from "@/lib/clubs";
import { mapsUrl } from "@/lib/meetings";

/**
 * Where a meeting is: the place's name, then its address (Jordan, 10 Dec). One pin, on the top line only.
 * With an address under it the place shows just its name ("Startup Building"), and the city and state stay
 * on the address line. The name is set in the serif so it reads as a name, apart from the lines under it.
 */
export function PlaceLines({ place, address, town, size = 22, className = "" }: { place?: string | null; address?: string | null; town: string | null; size?: number; className?: string }) {
  if (!place && !address) return null;
  const name = place ? (address ? placeName(place, town) : place) : null;
  return (
    <div className={`flex gap-2 ${className}`}>
      <span className="mt-0.5 shrink-0">
        <PinIcon size={size} />
      </span>
      <div className="min-w-0 space-y-0.5">
        {name && <p className="serif text-subheading leading-snug">{name}</p>}
        {address && (
          <p>
            <a href={mapsUrl(address)} target="_blank" rel="noopener" className="link">{address}</a>
          </p>
        )}
      </div>
    </div>
  );
}
