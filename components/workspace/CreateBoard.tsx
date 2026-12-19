"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, inputBase } from "@/components/ui";
import { lbl, Req, RemoveButton } from "@/components/organizer/controls";
import { setLocal, useLocal } from "@/lib/useLocal";

export type RoundOption = { competitionId: string; competitionName: string; roundId: string; roundName: string };
const field = `w-full ${inputBase}`;
export const LAST_BOARD = "workspace-last";

export default function CreateBoard({ rounds }: { rounds: RoundOption[] }) {
  const router = useRouter();
  const last = useLocal(LAST_BOARD);
  const [pick, setPick] = useState(0);
  const [team, setTeam] = useState("");
  const [names, setNames] = useState(["", ""]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const memberNames = names.map((n) => n.trim()).filter(Boolean);
    if (!team.trim()) return setError("Enter a team name.");
    if (!memberNames.length) return setError("Add at least one member.");
    setBusy(true); setError("");
    try {
      const r = rounds[pick];
      const res = await fetch("/api/workspaces", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ competitionId: r.competitionId, roundId: r.roundId, teamName: team, memberNames }) });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Could not create the board.");
      setLocal(LAST_BOARD, data.id);
      router.push(`/workspace/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the board.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={create} className="flex max-w-[560px] flex-col gap-4 rounded-2xl border border-border bg-surface p-6">
      <label className={lbl}>
        Contest round
        <select value={pick} onChange={(e) => setPick(Number(e.target.value))} className={field}>
          {rounds.map((r, i) => <option key={`${r.competitionId}/${r.roundId}`} value={i}>{r.competitionName} · {r.roundName}</option>)}
        </select>
      </label>
      <label className={lbl}>
        <span>Team name<Req /></span>
        <input value={team} maxLength={40} onChange={(e) => { setTeam(e.target.value); setError(""); }} className={field} />
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-[13px] font-medium text-text">Members<Req /></legend>
        {names.map((n, i) => (
          <div key={i} className="flex items-center gap-2">
            <input aria-label={`Member ${i + 1} name`} value={n} maxLength={40} onChange={(e) => { setNames(names.map((x, j) => (j === i ? e.target.value : x))); setError(""); }} className={field} />
            <RemoveButton label={`Remove member ${i + 1}`} disabled={names.length <= 1} onClick={() => setNames(names.filter((_, j) => j !== i))} />
          </div>
        ))}
        <div><Button variant="dashed" disabled={names.length >= 8} onClick={() => setNames([...names, ""])}>+ Add member</Button></div>
      </fieldset>
      {error && <p role="alert" className="text-[13px] font-medium text-bad-text">{error}</p>}
      <p className="text-[13px] font-medium text-muted">You get a private link to the board. Anyone with the link can edit it, so share it only with your team.</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create board"}</Button>
        {last && <Button variant="secondary" onClick={() => router.push(`/workspace/${last}`)}>Open my last board</Button>}
      </div>
    </form>
  );
}
