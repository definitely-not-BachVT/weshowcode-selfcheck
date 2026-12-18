"use client";

import { useState } from "react";
import { Badge, Button, Overline } from "@/components/ui";
import { RULES } from "@/lib/review";

const DEFAULT_RUBRIC = RULES.map((r) => `${r.name} (${r.weight}%): ${r.asks}`).join("\n");

export default function OrganizerPage() {
  const [enabled, setEnabled] = useState(true);
  const [rubric, setRubric] = useState(DEFAULT_RUBRIC);
  const [guardrails, setGuardrails] = useState("Never reveal scores of other teams.\nNever write the submission for the team.");
  const [keyMode, setKeyMode] = useState<"byok" | "hustly">("byok");
  const [saved, setSaved] = useState(false);
  const touch = <T,>(set: (v: T) => void) => (v: T) => { set(v); setSaved(false); };

  const field = "w-full rounded-lg border border-slate-200 p-3 text-base leading-6";
  return (
    <div className="flex max-w-[760px] flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Overline>Organizer</Overline>
        <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]">AI Self-Check settings</h1>
        <p className="text-base leading-6 text-slate-600">Participants score drafts against your rubric. It is advisory, runs alongside your normal submission, and has no deadline of its own.</p>
      </div>

      <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-e1">
        <label className="flex items-center justify-between gap-4">
          <span className="text-base font-medium">Enable Self-Check for this contest</span>
          <input type="checkbox" checked={enabled} onChange={(e) => touch(setEnabled)(e.target.checked)} className="size-5 accent-blue-600" />
        </label>

        <div className="flex flex-col gap-2">
          <label htmlFor="rubric" className="text-base font-medium">Public rubric</label>
          <textarea id="rubric" rows={7} value={rubric} onChange={(e) => touch(setRubric)(e.target.value)} className={field} />
          <p className="text-[13px] font-medium text-slate-400">One criterion per line: name (weight): what it asks.</p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="guardrails" className="text-base font-medium">Guardrails: what the AI must never reveal</label>
          <textarea id="guardrails" rows={3} value={guardrails} onChange={(e) => touch(setGuardrails)(e.target.value)} className={field} />
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-base font-medium">Who pays for the AI?</legend>
          {([
            ["byok", "Bring your own key", "You pay your provider directly. Use a billing-enabled project: free tiers may use content to improve products."],
            ["hustly", "Use hustly's key", "Convenient. hustly bills usage on a billing-enabled project."],
          ] as const).map(([v, t, d]) => (
            <label key={v} className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${keyMode === v ? "border-blue-600 bg-blue-50" : "border-slate-200"}`}>
              <input type="radio" name="key" checked={keyMode === v} onChange={() => touch(setKeyMode)(v)} className="mt-1 accent-blue-600" />
              <span><span className="block text-base font-medium">{t}</span><span className="block text-[13px] font-medium text-slate-600">{d}</span></span>
            </label>
          ))}
          {keyMode === "byok" && (
            <input type="password" aria-label="API key" placeholder="Paste API key (demo only, not stored)" autoComplete="off" className={field} />
          )}
        </fieldset>

        <div className="flex items-center gap-3">
          <Button onClick={() => setSaved(true)}>Save settings</Button>
          {saved && <Badge tone="success">Saved (demo, not persisted)</Badge>}
        </div>
      </div>
    </div>
  );
}
