"use client";

import { useEffect, useRef, useState } from "react";

export type AddressValue = { address: string; lat: number | null; lng: number | null; town?: string | null };
type Suggestion = { id: string; label: string; lat: number | null; lng: number | null; town: string | null };

function withAuth(p: URLSearchParams, auth?: { slug: string; key: string }) {
  if (auth?.key) {
    p.set("k", auth.key);
    p.set("c", auth.slug);
  }
}

/**
 * A street address with type-ahead: suggestions drop down under the field as you type, and a tap fills it in.
 * Typing your own address without picking one still works.
 */
export function AddressInput({
  id,
  name,
  value,
  onChange,
  auth,
  placeholder = "Start typing the street address",
}: {
  id: string;
  /** For a form that submits its fields itself. */
  name?: string;
  value: AddressValue;
  onChange: (v: AddressValue) => void;
  /** The organizer link's club and key, for organizers who aren't signed in. */
  auth?: { slug: string; key: string };
  placeholder?: string;
}) {
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const typed = useRef(false);
  const session = useRef("");
  const q = value.address;
  const slug = auth?.slug;
  const key = auth?.key;

  useEffect(() => {
    if (!typed.current || q.trim().length < 3) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      session.current ||= crypto.randomUUID();
      const p = new URLSearchParams({ q, s: session.current });
      withAuth(p, key && slug ? { key, slug } : undefined);
      try {
        const r = await fetch(`/api/address?${p}`, { signal: ctrl.signal });
        const data = (await r.json()) as { suggestions?: Suggestion[] };
        setItems(data.suggestions ?? []);
        setActive(-1);
        setOpen(true);
      } catch {
        /* typing on, or offline: the field still works by hand */
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, key, slug]);

  async function pick(s: Suggestion) {
    typed.current = false;
    setOpen(false);
    setItems([]);
    let picked = s;
    if (s.lat == null && s.id.startsWith("g:")) {
      const p = new URLSearchParams({ place: s.id, s: session.current });
      withAuth(p, auth);
      const r = await fetch(`/api/address?${p}`).then((x) => x.json()).catch(() => null);
      if (r?.place) picked = { ...s, ...r.place, label: r.place.label || s.label };
    }
    session.current = "";
    onChange({ address: picked.label, lat: picked.lat, lng: picked.lng, town: picked.town });
  }

  const listId = `${id}-list`;
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        value={q}
        onChange={(e) => {
          typed.current = true;
          onChange({ address: e.target.value, lat: null, lng: null });
        }}
        onKeyDown={(e) => {
          if (!open || !items.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, items.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            pick(items[active]);
          } else if (e.key === "Escape") setOpen(false);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onFocus={() => items.length && setOpen(true)}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && items.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        maxLength={300}
        className="field"
      />
      {open && items.length > 0 && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 z-20 mt-1 result-list shadow-lg">
          {items.map((s, i) => (
            <li
              key={s.id}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(s)}
              className={`cursor-pointer px-3 py-2.5 text-left ${i === active ? "bg-page" : "hover:bg-page"}`}
            >
              {s.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
