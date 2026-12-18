"use client";

import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import type { AiProvider } from "@/lib/contests";
import { PROVIDER_IDS, PROVIDERS, type ProviderId } from "@/lib/providers/catalog";
import { field, hint, lbl, Req, Segmented } from "./controls";

// Who pays for the AI and which AI it is. The key is sent to the server once and never comes back: savedHint is all we ever see of it.
export default function AiProviderSettings({
  value, onChange, savedHint, token, competitionId, roundId,
}: { value: AiProvider; onChange: (v: AiProvider) => void; savedHint: string; token: string; competitionId: string; roundId: string }) {
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const own = value.source === "own";
  const set = (patch: Partial<AiProvider>) => { setTest(null); onChange({ ...value, ...patch }); };

  async function runTest() {
    setTesting(true);
    setTest(null);
    try {
      const res = await fetch("/api/organizer/test-key", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-organizer-token": token },
        body: JSON.stringify({ provider: value.provider, model: value.model, apiKey: value.apiKey, competitionId, roundId }),
      });
      const data = await res.json();
      setTest(res.ok ? { ok: true, text: "The key works." } : { ok: false, text: data.error ?? "The key test failed." });
    } catch {
      setTest({ ok: false, text: "Could not reach the server." });
    } finally {
      setTesting(false);
    }
  }

  return (
    <fieldset className="flex flex-col gap-4 rounded-xl bg-inset p-4">
      <legend className="sr-only">AI provider</legend>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p aria-hidden className="mr-auto text-base font-medium">Who pays for the AI?</p>
        <Segmented
          label="Who pays for the AI" value={value.source} onChange={(source) => set(source === "hustly" ? { source, provider: "gemini", model: "", apiKey: "" } : { source })}
          options={[{ value: "hustly", label: "Hustly's key" }, { value: "own", label: "My own key" }]}
        />
      </div>
      {!own ? (
        <p className={hint}>Hustly pays and runs the AI. Reviews use Google Gemini. This round is limited by Hustly&apos;s server-wide hourly quota.</p>
      ) : (
        <>
          <p className={hint}>Your provider bills you directly. Use a billing-enabled project: free tiers may use content to improve products. The key is stored on the server only and is never shown again.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={lbl}>
              AI provider
              <select
                value={value.provider} className={field}
                onChange={(e) => set({ provider: e.target.value as ProviderId, model: "", apiKey: "" })}
              >
                {PROVIDER_IDS.map((id) => <option key={id} value={id}>{PROVIDERS[id].label}</option>)}
              </select>
            </label>
            <label className={lbl}>
              Model (optional)
              <input value={value.model} onChange={(e) => set({ model: e.target.value })} placeholder={PROVIDERS[value.provider].model} maxLength={64} autoComplete="off" spellCheck={false} className={field} />
            </label>
          </div>
          <label className={lbl}>
            <span>API key<Req /></span>
            <input
              type="password" value={value.apiKey ?? ""} onChange={(e) => set({ apiKey: e.target.value })} autoComplete="off" spellCheck={false}
              placeholder={savedHint ? "Leave empty to keep the saved key" : "Paste your API key"} className={field}
            />
            <span className={hint}>{savedHint ? `Saved key ${savedHint}. Type a new key to replace it.` : "Not saved yet."}</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={runTest} disabled={testing || (!value.apiKey && !savedHint)}>{testing ? "Testing…" : "Test key"}</Button>
            <span role="status">
              {test && <Badge tone={test.ok ? "success" : "danger"}>{test.text}</Badge>}
            </span>
          </div>
        </>
      )}
    </fieldset>
  );
}
