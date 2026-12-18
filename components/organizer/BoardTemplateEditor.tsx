"use client";

import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import { PRIORITY_LABEL } from "@/lib/workspaceView";
import { MAX_TEMPLATE_TASKS, PRIORITIES, templateFor, type Priority, type TemplateTask } from "@/lib/workspace";
import type { Competition } from "@/lib/contests";
import { field, lbl, numValue, RemoveButton } from "./controls";

// Starter tasks every new team board in this competition begins with. Teams get a copy they can change freely.
export default function BoardTemplateEditor({ comp, token, onSaved }: { comp: Competition; token: string; onSaved: (tasks: TemplateTask[]) => void }) {
  const [base, setBase] = useState<TemplateTask[]>(comp.boardTemplate ?? []);
  const [tasks, setTasks] = useState<TemplateTask[]>(base);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(tasks) !== JSON.stringify(base);
  // Rubric tags: every criterion of every round, once.
  const criteria = [...new Map(comp.rounds.flatMap((r) => r.selfCheck?.criteria ?? []).map((c) => [c.id, c.name])).entries()];
  const edit = (i: number, p: Partial<TemplateTask>) => { setTasks(tasks.map((t, j) => (j === i ? { ...t, ...p } : t))); setSaved(false); };
  const bad = tasks.some((t) => !t.title.trim() || !(Number(t.dueDaysBefore) >= 0));

  async function save() {
    setSaving(true); setError("");
    const res = await fetch(`/api/organizer/competitions/${comp.id}/board-template`, { method: "PUT", headers: { "Content-Type": "application/json", "x-organizer-token": token }, body: JSON.stringify({ tasks }) });
    const data = await res.json().catch(() => null);
    setSaving(false);
    if (!res.ok) return setError(data?.error ?? "Could not save the template.");
    setBase(data.tasks); setTasks(data.tasks); setSaved(true); onSaved(data.tasks);
  }

  return (
    <section aria-labelledby="tpl-h" className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6 shadow-e1 sm:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h2 id="tpl-h" className="text-base font-medium">Team board template</h2>
          <p className="text-[13px] font-medium text-text">The starter tasks every team in {comp.name} gets on its board. Leave it empty to use Hustly&apos;s default tasks.</p>
        </div>
        {!base.length && <Badge>Using Hustly&apos;s defaults</Badge>}
      </div>

      {tasks.map((t, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-xl border border-border bg-inset p-4">
          <div className="flex items-end gap-2">
            <label className={`${lbl} flex-1`}>Task title<input aria-label={`Task ${i + 1} title`} value={t.title} maxLength={120} onChange={(e) => edit(i, { title: e.target.value })} className={field} /></label>
            <RemoveButton label={`Remove task ${i + 1}`} onClick={() => { setTasks(tasks.filter((_, j) => j !== i)); setSaved(false); }} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={lbl}>Priority
              <select value={t.priority} onChange={(e) => edit(i, { priority: e.target.value as Priority })} className={field}>{PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}</select>
            </label>
            <label className={lbl}>Due, days before the round closes
              <input type="number" min={0} max={60} value={numValue(t.dueDaysBefore)} onChange={(e) => edit(i, { dueDaysBefore: e.target.valueAsNumber })} className={field} />
            </label>
          </div>
          {criteria.length > 0 && (
            <fieldset className="flex flex-wrap gap-2">
              <legend className="mb-1 text-[13px] font-medium text-text">Rubric criteria it serves</legend>
              {criteria.map(([id, name]) => {
                const on = t.criterionIds.includes(id);
                return (
                  <label key={id} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[15px] font-medium ${on ? "border-ok bg-ok-bg text-ok-text" : "border-border-strong text-foreground"}`}>
                    <input type="checkbox" checked={on} onChange={() => edit(i, { criterionIds: on ? t.criterionIds.filter((x) => x !== id) : [...t.criterionIds, id] })} className="accent-[var(--ok)]" />
                    {name}
                  </label>
                );
              })}
            </fieldset>
          )}
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button variant="dashed" disabled={tasks.length >= MAX_TEMPLATE_TASKS} onClick={() => { setTasks([...tasks, { title: "", priority: "medium", criterionIds: [], dueDaysBefore: 3 }]); setSaved(false); }}>+ Add task</Button>
        {!tasks.length && <Button variant="ghost" onClick={() => setTasks(templateFor({ ...comp, boardTemplate: undefined }))}>Start from Hustly&apos;s defaults</Button>}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Button onClick={save} disabled={saving || !dirty || bad}>{saving ? "Saving…" : "Save template"}</Button>
        <Button variant="secondary" onClick={() => { setTasks(base); setError(""); }} disabled={!dirty || saving}>Discard changes</Button>
        <div role="status" className="flex items-center gap-2">
          {dirty && !saving && <Badge tone="warning">Unsaved changes</Badge>}
          {saved && !dirty && <Badge tone="success">Saved. New boards use it.</Badge>}
          {error && <p role="alert" className="text-[13px] font-medium text-bad-text">{error}</p>}
        </div>
      </div>
      <p className="text-[13px] font-medium text-muted">Boards teams already created keep their own tasks.</p>
    </section>
  );
}
