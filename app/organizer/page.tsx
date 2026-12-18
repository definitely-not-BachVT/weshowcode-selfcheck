"use client";

import { useState } from "react";
import { Badge, Button, Overline } from "@/components/ui";
import { checkCriteria, type Competition, type Criterion, type SelfCheck } from "@/lib/contests";

const box = "rounded-lg border border-slate-200 bg-white p-3 text-base leading-6";
const field = `w-full ${box}`;
const lbl = "flex flex-col gap-1 text-[13px] font-medium text-slate-600";
const STARTER: Criterion[] = [{ id: "c-starter", name: "Clarity", weight: 100, asks: "Is the idea clear and specific?" }];
const GUARDRAILS = "Never reveal scores of other teams.\nNever write the submission for the team.";

function Switch({ checked, onChange, labelId }: { checked: boolean; onChange: (v: boolean) => void; labelId: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelId} onClick={() => onChange(!checked)} className="inline-flex h-11 shrink-0 items-center">
      <span className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${checked ? "bg-blue-600" : "bg-slate-400"}`}>
        <span className={`inline-block size-5 rounded-full bg-white shadow-e1 transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`} />
      </span>
    </button>
  );
}

function RemoveIcon() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5" />
    </svg>
  );
}

const snapshot = (s: SelfCheck | undefined): SelfCheck => ({ enabled: s?.enabled ?? false, criteria: s?.criteria ?? STARTER, guardrails: s?.guardrails ?? GUARDRAILS });

function SelfCheckForm({ initial, onSave }: { initial: SelfCheck | undefined; onSave: (s: SelfCheck) => Promise<string | null> }) {
  const [base, setBase] = useState(() => snapshot(initial)); // last saved state: Discard returns here
  const [enabled, setEnabled] = useState(base.enabled);
  const [criteria, setCriteria] = useState<Criterion[]>(base.criteria);
  const [guardrails, setGuardrails] = useState(base.guardrails);
  const [keyMode, setKeyMode] = useState<"byok" | "hustly">("hustly");
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  const edit = (id: string, patch: Partial<Criterion>) => setCriteria((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const problem = enabled ? checkCriteria(criteria) : null;
  const total = criteria.reduce((n, c) => n + (c.weight || 0), 0);
  const dirty = JSON.stringify({ enabled, criteria, guardrails }) !== JSON.stringify(base);

  async function save() {
    setSaving(true);
    const next = { enabled, criteria, guardrails };
    const err = await onSave(next);
    setSaving(false);
    setSaved(!err);
    setSaveError(err ?? "");
    if (!err) setBase(structuredClone(next));
  }

  function discard() {
    setEnabled(base.enabled);
    setCriteria(structuredClone(base.criteria));
    setGuardrails(base.guardrails);
    setSaveError("");
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-e1 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <span id="selfcheck-label" className="text-base font-medium">Use AI Self-Check provided by Hustly for this round</span>
          <Switch checked={enabled} onChange={setEnabled} labelId="selfcheck-label" />
        </div>

        {enabled && (
          <>
            <fieldset className="flex flex-col gap-3">
              <legend className="sr-only">Public rubric</legend>
              <div className="flex flex-wrap items-center gap-3">
                <p aria-hidden className="mr-auto text-base font-medium">Public rubric</p>
                <Badge tone={total === 100 ? "success" : "warning"}>Total weight {total}%</Badge>
                <Button
                  variant="secondary"
                  onClick={() => setCriteria((cs) => [...cs, { id: `c-${Date.now().toString(36)}`, name: "New criterion", weight: 10, asks: "What should this criterion check?" }])}
                  disabled={criteria.length >= 10}
                >
                  + Add criterion
                </Button>
              </div>
              {criteria.map((c) => (
                <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_88px_44px] items-end gap-x-2 gap-y-2 rounded-lg bg-soft p-3">
                  <label className={lbl}>
                    Name
                    <input value={c.name} onChange={(e) => edit(c.id, { name: e.target.value })} className={`${box} w-full`} />
                  </label>
                  <label className={lbl}>
                    Weight (%)
                    <input
                      type="number" min={1} max={100} value={Number.isNaN(c.weight) ? "" : c.weight}
                      onChange={(e) => edit(c.id, { weight: e.target.valueAsNumber })} className={`${box} w-full`}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove ${c.name || "criterion"}`}
                    onClick={() => setCriteria((cs) => cs.filter((x) => x.id !== c.id))}
                    disabled={criteria.length <= 1}
                    className="inline-flex size-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-white hover:text-bad-text disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <RemoveIcon />
                  </button>
                  <label className={`${lbl} col-span-3`}>
                    What it asks
                    <input value={c.asks} onChange={(e) => edit(c.id, { asks: e.target.value })} className={`${box} w-full`} />
                  </label>
                </div>
              ))}
            </fieldset>

            <div className="flex flex-col gap-2">
              <label htmlFor="guardrails" className="text-base font-medium">Guardrails: what the AI must never reveal</label>
              <textarea id="guardrails" rows={3} value={guardrails} onChange={(e) => setGuardrails(e.target.value)} className={field} />
            </div>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 text-base font-medium">Who pays for the AI?</legend>
              {([
                ["byok", "Bring your own key", "You pay your provider directly. Use a billing-enabled project: free tiers may use content to improve products."],
                ["hustly", "Use Hustly's key", "Convenient. Hustly bills usage on a billing-enabled project."],
              ] as const).map(([v, t, d]) => (
                <label key={v} className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${keyMode === v ? "border-blue-600 bg-blue-50" : "border-slate-200"}`}>
                  <input type="radio" name="key" checked={keyMode === v} onChange={() => setKeyMode(v)} className="mt-1 accent-blue-600" />
                  <span><span className="block text-base font-medium">{t}</span><span className="block text-[13px] font-medium text-slate-600">{d}</span></span>
                </label>
              ))}
              <p className="text-[13px] font-medium text-slate-400">Demo only: this choice is not saved. The server uses its own key.</p>
            </fieldset>
          </>
        )}
      </div>

      <aside aria-label="Save settings" className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-e1 lg:sticky lg:top-6">
        {enabled && (
          <div className="flex flex-col gap-1">
            <Overline>Total weight</Overline>
            <p className="font-display text-[28px] font-bold leading-8 tracking-tight">{total} / 100</p>
            {problem && <p role="alert" className="text-[13px] font-medium text-bad-text">{problem}</p>}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Button onClick={save} disabled={!!problem || saving || !dirty}>{saving ? "Saving…" : "Save settings"}</Button>
          <Button variant="secondary" onClick={discard} disabled={!dirty || saving}>Discard changes</Button>
        </div>
        <div role="status" className="flex flex-col gap-2">
          {dirty && !saving && <Badge tone="warning">Unsaved changes</Badge>}
          {saved && !dirty && <Badge tone="success">Saved on the server (demo, in memory)</Badge>}
          {saveError && <p role="alert" className="text-[13px] font-medium text-bad-text">{saveError}</p>}
        </div>
      </aside>
    </div>
  );
}

export default function OrganizerPage() {
  const [token, setToken] = useState("");
  const [comps, setComps] = useState<Competition[] | null>(null);
  const [error, setError] = useState("");
  const [compId, setCompId] = useState("");
  const [roundId, setRoundId] = useState("");

  const headers = { "Content-Type": "application/json", "x-organizer-token": token };
  const comp = comps?.find((c) => c.id === compId) ?? comps?.[0];
  const round = comp?.rounds.find((r) => r.id === roundId) ?? comp?.rounds[0];

  async function load() {
    setError("");
    const res = await fetch("/api/organizer/competitions", { headers });
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Could not load competitions.");
    setComps(data);
  }

  async function save(selfCheck: SelfCheck): Promise<string | null> {
    if (!comp || !round) return "Nothing selected.";
    const res = await fetch(`/api/organizer/competitions/${comp.id}/rounds/${round.id}`, { method: "PUT", headers, body: JSON.stringify(selfCheck) });
    const data = await res.json();
    if (!res.ok) return data.error ?? "Could not save.";
    setComps((cs) => cs?.map((c) => (c.id !== comp.id ? c : { ...c, rounds: c.rounds.map((r) => (r.id === round.id ? { ...r, selfCheck: data } : r)) })) ?? null);
    return null;
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex max-w-[720px] flex-col gap-3">
        <Overline>Organizer</Overline>
        <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]">AI Self-Check settings</h1>
        <p className="text-base leading-6 text-slate-600">Turn Self-Check on for a round and set its rubric. Participants score drafts against it. It is advisory, runs alongside your normal submission, and has no deadline of its own.</p>
      </div>

      {!comps ? (
        <div className="flex max-w-[480px] flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-e1">
          <label htmlFor="token" className="text-base font-medium">Organizer passcode</label>
          <input id="token" type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" className={field} />
          <p className="text-[13px] font-medium text-slate-400">Demo only: set ORGANIZER_TOKEN on the server. Local development accepts &quot;demo&quot;.</p>
          {error && <p role="alert" className="text-[13px] font-medium text-bad-text">{error}</p>}
          <div><Button onClick={load} disabled={!token}>Open settings</Button></div>
        </div>
      ) : (
        comp && round && (
          <>
            <div className="grid gap-4 sm:grid-cols-[2fr_3fr] lg:max-w-[calc(100%-344px)]">
              <div className="flex min-w-0 flex-col gap-2">
                <label htmlFor="comp" className="text-base font-medium">Competition</label>
                <select id="comp" value={comp.id} onChange={(e) => { setCompId(e.target.value); setRoundId(""); }} className={field}>
                  {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <label htmlFor="round" className="text-base font-medium">Round</label>
                <select id="round" value={round.id} onChange={(e) => setRoundId(e.target.value)} className={field}>
                  {comp.rounds.map((r) => <option key={r.id} value={r.id}>{r.name}{r.selfCheck?.enabled ? " (Self-Check on)" : ""}</option>)}
                </select>
              </div>
            </div>
            <SelfCheckForm key={`${comp.id}/${round.id}`} initial={round.selfCheck} onSave={save} />
          </>
        )
      )}
    </div>
  );
}
