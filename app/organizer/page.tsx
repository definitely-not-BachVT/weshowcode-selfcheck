"use client";

import { useState } from "react";
import CriterionCard from "@/components/organizer/CriterionCard";
import { field, Req, Switch } from "@/components/organizer/controls";
import BoardTemplateEditor from "@/components/organizer/BoardTemplateEditor";
import AiProviderSettings from "@/components/organizer/AiProviderSettings";
import ScoringSettings from "@/components/organizer/ScoringSettings";
import TestPanel from "@/components/organizer/TestPanel";
import { Badge, Button, Overline } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { checkSelfCheck, DEFAULT_AI, DEFAULT_SCORING, emptyGrading, normalizeSelfCheck, type Competition, type Criterion, type SelfCheck } from "@/lib/contests";

const STARTER: Criterion = { id: "c-starter", name: "Clarity", weight: 100, maxPoints: 10, asks: "Is the idea clear and specific?", aiGrading: emptyGrading() };
const GUARDRAILS = "Never reveal scores of other teams.\nNever write the submission for the team.";

const snapshot = (s: SelfCheck | undefined): SelfCheck =>
  s ? structuredClone(s) : { enabled: false, aiPlan: false, scoringConfig: { ...DEFAULT_SCORING }, aiProvider: { ...DEFAULT_AI }, criteria: [STARTER], guardrails: GUARDRAILS };

function SelfCheckForm({ initial, onSave, token, competitionId, roundId }: { initial: SelfCheck | undefined; onSave: (s: SelfCheck) => Promise<SelfCheck | string>; token: string; competitionId: string; roundId: string }) {
  const t = useT();
  const [base, setBase] = useState(() => snapshot(initial)); // last saved state: Discard returns here
  const [draft, setDraft] = useState<SelfCheck>(base);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  const { enabled, criteria, scoringConfig: cfg } = draft;
  const points = cfg.mode === "points";
  const patch = (p: Partial<SelfCheck>) => setDraft((d) => ({ ...d, ...p }));
  const edit = (id: string, p: Partial<Criterion>) => patch({ criteria: criteria.map((c) => (c.id === id ? { ...c, ...p } : c)) });
  // The saved key never reaches the browser, only a hint. Blank key + hint for the same provider means "keep the saved key".
  const ai = draft.aiProvider;
  const savedHint = base.aiProvider.source === "own" && base.aiProvider.provider === ai.provider ? (base.aiProvider.keyHint ?? "") : "";
  const keepsKey = ai.source === "own" && !ai.apiKey && !!savedHint;
  const problem = enabled ? checkSelfCheck(keepsKey ? { ...draft, aiProvider: { ...ai, apiKey: "saved-key-on-server" } } : draft) : null;
  const total = criteria.reduce((n, c) => n + ((points ? c.maxPoints : c.weight) || 0), 0);
  const dirty = JSON.stringify(draft) !== JSON.stringify(base);

  async function save() {
    setSaving(true);
    const res = await onSave(draft);
    setSaving(false);
    setSaved(typeof res !== "string");
    setSaveError(typeof res === "string" ? res : "");
    if (typeof res !== "string") {
      setBase(structuredClone(res)); // the server's copy: key replaced by a hint
      setDraft(structuredClone(res));
    }
  }

  function discard() {
    setDraft(structuredClone(base));
    setSaveError("");
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col gap-6 rounded-2xl border border-border bg-surface p-6 shadow-e1 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <span id="selfcheck-label" className="text-base font-medium">{t("Use AI Self-Check provided by Hustly for this round", "Dùng AI Self-Check do Hustly cung cấp cho vòng này")}</span>
          <Switch checked={enabled} onChange={(v) => patch({ enabled: v })} labelId="selfcheck-label" />
        </div>

        {enabled && (
          <>
            <div className="flex items-center justify-between gap-4">
              <span id="aiplan-label" className="text-base font-medium">{t("Let teams use AI planning help on their Workspace board", "Cho phép các nhóm dùng AI hỗ trợ lập kế hoạch trên bảng Workspace")}</span>
              <Switch checked={!!draft.aiPlan} onChange={(v) => patch({ aiPlan: v })} labelId="aiplan-label" />
            </div>

            <ScoringSettings value={cfg} onChange={(scoringConfig) => patch({ scoringConfig })} />

            <fieldset className="flex flex-col gap-3">
              <legend className="sr-only">Rubric</legend>
              <div className="flex flex-wrap items-center gap-3">
                <p aria-hidden className="mr-auto text-base font-medium">Rubric</p>
                <Badge tone={points || total === 100 ? "success" : "warning"}>{points ? t(`Total ${total} pts`, `Tổng ${total} điểm`) : t(`Total weight ${total}%`, `Tổng trọng số ${total}%`)}</Badge>
                <Button
                  variant="dashed" disabled={criteria.length >= 10}
                  onClick={() => patch({ criteria: [...criteria, { id: `c-${Date.now().toString(36)}`, name: "New criterion", weight: 10, maxPoints: 10, asks: "What should this criterion check?", aiGrading: emptyGrading() }] })}
                >
                  {t("+ Add criterion", "+ Thêm tiêu chí")}
                </Button>
              </div>
              {criteria.map((c) => (
                <CriterionCard key={c.id} c={c} cfg={cfg} canRemove={criteria.length > 1} onChange={(p) => edit(c.id, p)} onRemove={() => patch({ criteria: criteria.filter((x) => x.id !== c.id) })} />
              ))}
            </fieldset>

            <div className="flex flex-col gap-2">
              <label htmlFor="guardrails" className="text-base font-medium">{t("Guardrails: what the AI must never reveal", "Giới hạn: những gì AI không được tiết lộ")}</label>
              <textarea id="guardrails" rows={3} maxLength={1000} value={draft.guardrails} onChange={(e) => patch({ guardrails: e.target.value })} className={field} />
            </div>

            <AiProviderSettings value={ai} onChange={(aiProvider) => patch({ aiProvider })} savedHint={savedHint} token={token} competitionId={competitionId} roundId={roundId} />
          </>
        )}
      </div>

      <aside aria-label={t("Save settings", "Lưu cài đặt")} className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6 shadow-e1 lg:sticky lg:top-6 lg:max-h-[calc(100vh-48px)] lg:overflow-y-auto">
        {enabled && (
          <div className="flex flex-col gap-1">
            <Overline>{points ? t("Total points", "Tổng điểm") : t("Total weight", "Tổng trọng số")}</Overline>
            <p className="font-display text-[28px] font-bold leading-8 tracking-tight">{points ? `${total} ${t("pts", "điểm")}` : `${total} / 100`}</p>
            {problem && <p role="alert" className="text-[13px] font-medium text-bad-text">{problem}</p>}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Button onClick={save} disabled={!!problem || saving || !dirty}>{saving ? t("Saving…", "Đang lưu…") : t("Save settings", "Lưu cài đặt")}</Button>
          <Button variant="secondary" onClick={discard} disabled={!dirty || saving}>{t("Discard changes", "Bỏ thay đổi")}</Button>
        </div>
        <div role="status" className="flex flex-col gap-2">
          {dirty && !saving && <Badge tone="warning">{t("Unsaved changes", "Có thay đổi chưa lưu")}</Badge>}
          {saved && !dirty && <Badge tone="success">{t("Saved on the server (demo, in memory)", "Đã lưu trên máy chủ (bản demo)")}</Badge>}
          {saveError && <p role="alert" className="text-[13px] font-medium text-bad-text">{saveError}</p>}
        </div>
        {enabled && <TestPanel selfCheck={draft} token={token} problem={problem} competitionId={competitionId} roundId={roundId} />}
      </aside>
    </div>
  );
}

export default function OrganizerPage() {
  const t = useT();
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
    if (!res.ok) return setError(data.error ?? t("Could not load competitions.", "Không tải được danh sách cuộc thi."));
    setComps(data.map((c: Competition) => ({ ...c, rounds: c.rounds.map((r) => (r.selfCheck ? { ...r, selfCheck: normalizeSelfCheck(r.selfCheck) } : r)) })));
  }

  async function save(selfCheck: SelfCheck): Promise<SelfCheck | string> {
    if (!comp || !round) return t("Nothing selected.", "Chưa chọn gì.");
    const res = await fetch(`/api/organizer/competitions/${comp.id}/rounds/${round.id}`, { method: "PUT", headers, body: JSON.stringify(selfCheck) });
    const data = await res.json();
    if (!res.ok) return data.error ?? t("Could not save.", "Không thể lưu.");
    const saved = normalizeSelfCheck(data);
    setComps((cs) => cs?.map((c) => (c.id !== comp.id ? c : { ...c, rounds: c.rounds.map((r) => (r.id === round.id ? { ...r, selfCheck: saved } : r)) })) ?? null);
    return saved;
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex max-w-[720px] flex-col gap-3">
        <Overline>{t("Organizer", "Ban tổ chức")}</Overline>
        <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]">{t("AI Self-Check settings", "Cài đặt AI Self-Check")}</h1>
        <p className="text-base leading-6 text-text">{t("Turn Self-Check on for a round and set its rubric. Participants score drafts against it. It is advisory, runs alongside your normal submission, and has no deadline of its own.", "Bật Self-Check cho một vòng và đặt rubric. Thí sinh chấm bản nháp theo rubric đó. Chỉ mang tính tham khảo, chạy song song với bài nộp chính thức và không có hạn chót riêng.")}</p>
      </div>

      {!comps ? (
        <div className="flex max-w-[480px] flex-col gap-3 rounded-2xl border border-border bg-surface p-6 shadow-e1">
          <label htmlFor="token" className="text-base font-medium">{t("Organizer passcode", "Mật khẩu ban tổ chức")}<Req /></label>
          <input id="token" type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" className={field} />
          <p className="text-[13px] font-medium text-muted">{t("Demo only: set ORGANIZER_TOKEN on the server. Local development accepts \"demo\".", "Chỉ dùng cho demo: đặt ORGANIZER_TOKEN trên máy chủ. Khi chạy cục bộ có thể dùng \"demo\".")}</p>
          {error && <p role="alert" className="text-[13px] font-medium text-bad-text">{error}</p>}
          <div><Button onClick={load} disabled={!token}>{t("Open settings", "Mở cài đặt")}</Button></div>
        </div>
      ) : (
        comp && round && (
          <>
            <div className="grid gap-4 sm:grid-cols-[2fr_3fr] lg:max-w-[calc(100%-344px)]">
              <div className="flex min-w-0 flex-col gap-2">
                <label htmlFor="comp" className="text-base font-medium">{t("Competition", "Cuộc thi")}</label>
                <select id="comp" value={comp.id} onChange={(e) => { setCompId(e.target.value); setRoundId(""); }} className={field}>
                  {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <label htmlFor="round" className="text-base font-medium">{t("Round", "Vòng")}</label>
                <select id="round" value={round.id} onChange={(e) => setRoundId(e.target.value)} className={field}>
                  {comp.rounds.map((r) => <option key={r.id} value={r.id}>{r.name}{r.selfCheck?.enabled ? t(" (Self-Check on)", " (có Self-Check)") : ""}</option>)}
                </select>
              </div>
            </div>
            <SelfCheckForm key={`${comp.id}/${round.id}`} initial={round.selfCheck} onSave={save} token={token} competitionId={comp.id} roundId={round.id} />
            <div className="lg:max-w-[calc(100%-344px)]">
              <BoardTemplateEditor key={comp.id} comp={comp} token={token} onSaved={(boardTemplate) => setComps((cs) => cs?.map((c) => (c.id === comp.id ? { ...c, boardTemplate: boardTemplate.length ? boardTemplate : undefined } : c)) ?? null)} />
            </div>
          </>
        )
      )}
    </div>
  );
}
