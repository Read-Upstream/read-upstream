"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { disconnect, sendHistory, setConnectionClub, setConnectionTopic, skipHistory } from "@/app/connection-actions";
import { disconnectApp } from "@/app/developer-actions";
import type { Topic } from "@/lib/connections";

function Switch({ label, initial, save }: { label: string; initial: boolean; save: (on: boolean) => Promise<{ ok: boolean }> }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        className="check mt-0.5"
        checked={on}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.checked;
          setOn(v);
          start(async () => {
            const r = await save(v);
            if (!r.ok) setOn(!v);
          });
        }}
      />
      <span>{label}</span>
    </label>
  );
}

export function TopicSwitch({ topic, label, initial }: { topic: Topic; label: string; initial: boolean }) {
  return <Switch label={label} initial={initial} save={(on) => setConnectionTopic(topic, on)} />;
}

export function ClubSwitch({ chapterId, name, initial }: { chapterId: string; name: string; initial: boolean }) {
  return <Switch label={name} initial={initial} save={(on) => setConnectionClub(chapterId, on)} />;
}

export function HistoryAsk({ appName }: { appName: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [done, setDone] = useState<string | null>(null);
  if (done) return <p className="card mt-6 p-5">{done}</p>;
  return (
    <div className="card mt-6 p-5">
      <p className="font-semibold">Send what you&rsquo;ve already read too?</p>
      <p className="mt-1 text-fg-muted">
        Your clubs, the books you finished and the meetings you went to before today. It&rsquo;s sent once.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-primary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await sendHistory();
              setDone(r.ok ? `Sending your history to ${appName}.` : "We couldn't send that just now. Please try again.");
              router.refresh();
            })
          }
        >
          Send my history
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await skipHistory();
              setDone("Only new reading will be sent.");
            })
          }
        >
          Only from now on
        </button>
      </div>
    </div>
  );
}

export function DisconnectButton({ appName }: { appName: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sure, setSure] = useState(false);
  if (!sure)
    return (
      <button type="button" className="btn-secondary" onClick={() => setSure(true)}>
        Disconnect {appName}
      </button>
    );
  return (
    <div>
      <p>Stop sending your reading to {appName}? What&rsquo;s already there stays there.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-primary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await disconnect();
              router.refresh();
            })
          }
        >
          Disconnect
        </button>
        <button type="button" className="btn-secondary" disabled={pending} onClick={() => setSure(false)}>
          Keep it
        </button>
      </div>
    </div>
  );
}

export function AppDisconnect({ appId, name }: { appId: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn-secondary btn-sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await disconnectApp(appId);
          router.refresh();
        })
      }
    >
      Disconnect {name}
    </button>
  );
}
