"use client";

import Link from "next/link";
import { useState } from "react";
import { inputBase } from "@/components/ui";
import { lbl } from "@/components/organizer/controls";
import { LINK_KEYS, type Links } from "@/lib/workspace";

// Only web links are ever saved or rendered as <a href>: javascript: and data: URLs must not become clickable.
const isWebUrl = (v: string) => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };
const LABEL: Record<keyof Links, string> = { github: "GitHub", figma: "Figma", slides: "Slides", video: "Demo video", memo: "Founder memo" };

// Where the team keeps what it will submit. A link is saved when the field loses focus.
export default function SubmissionHub({ links, onSave, selfCheckHref }: { links: Links; onSave: (l: Links) => void; selfCheckHref?: string }) {
  const [draft, setDraft] = useState(links);
  const [prev, setPrev] = useState(links);
  const [bad, setBad] = useState<keyof Links | null>(null);
  // Adopt a newer board (after a conflict) without clobbering what the user is typing otherwise.
  if (links !== prev) { setPrev(links); setDraft(links); }
  return (
    <section aria-labelledby="hub-h" className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <h2 id="hub-h" className="text-[15px] font-semibold">Submission hub</h2>
      {LINK_KEYS.map((k) => (
        <label key={k} className={lbl}>
          <span className="flex items-center justify-between">
            {LABEL[k]}
            {isWebUrl(links[k]) && <a href={links[k]} target="_blank" rel="noopener noreferrer" className="text-link underline">Open</a>}
          </span>
          <input
            type="url" inputMode="url" placeholder="https://" maxLength={300} value={draft[k]} className={`w-full ${inputBase}`}
            aria-invalid={bad === k} aria-describedby={bad === k ? `hub-err-${k}` : undefined}
            onChange={(e) => { setDraft({ ...draft, [k]: e.target.value }); setBad((b) => (b === k ? null : b)); }}
            onBlur={() => {
              const v = draft[k].trim();
              if (v === links[k]) return;
              if (v && !isWebUrl(v)) return setBad(k);
              onSave({ ...links, [k]: v }); // saved links plus this field only, never another field's unfinished draft
            }}
          />
          {bad === k && <span id={`hub-err-${k}`} role="alert" className="text-bad-text">Use a web address that starts with http:// or https://.</span>}
        </label>
      ))}
      {selfCheckHref && <Link href={selfCheckHref} className="inline-flex min-h-11 items-center justify-center rounded-full border border-border-strong px-6 text-[15px] font-semibold hover:bg-inset">Run AI Self-Check</Link>}
    </section>
  );
}
