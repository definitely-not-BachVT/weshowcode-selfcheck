"use client";

import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import type { AiProvider } from "@/lib/contests";
import { useT } from "@/lib/i18n";
import { PROVIDER_IDS, PROVIDERS, type ProviderId } from "@/lib/providers/catalog";
import { field, hint, lbl, Req, Segmented } from "./controls";

// Who pays for the AI and which AI it is. The key is sent to the server once and never comes back: savedHint is all we ever see of it.
export default function AiProviderSettings({
  value, onChange, savedHint, token, competitionId, roundId,
}: { value: AiProvider; onChange: (v: AiProvider) => void; savedHint: string; token: string; competitionId: string; roundId: string }) {
  const t = useT();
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
      setTest(res.ok ? { ok: true, text: t("The key works.", "Khóa hoạt động.") } : { ok: false, text: data.error ?? t("The key test failed.", "Thử khóa không thành công.") });
    } catch {
      setTest({ ok: false, text: t("Could not reach the server.", "Không kết nối được máy chủ.") });
    } finally {
      setTesting(false);
    }
  }

  return (
    <fieldset className="flex flex-col gap-4 rounded-xl bg-inset p-4">
      <legend className="sr-only">{t("AI provider", "Nhà cung cấp AI")}</legend>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p aria-hidden className="mr-auto text-base font-medium">{t("Who pays for the AI?", "Ai trả tiền cho AI?")}</p>
        <Segmented
          label={t("Who pays for the AI", "Ai trả tiền cho AI")} value={value.source} onChange={(source) => set(source === "hustly" ? { source, provider: "gemini", model: "", apiKey: "" } : { source })}
          options={[{ value: "hustly", label: t("Hustly's key", "Khóa của Hustly") }, { value: "own", label: t("My own key", "Khóa của tôi") }]}
        />
      </div>
      {!own ? (
        <p className={hint}>{t("Hustly pays and runs the AI. Reviews use Google Gemini. This round is limited by Hustly's server-wide hourly quota.", "Hustly trả tiền và vận hành AI. Việc chấm dùng Google Gemini. Vòng này bị giới hạn bởi hạn mức theo giờ chung của máy chủ Hustly.")}</p>
      ) : (
        <>
          <p className={hint}>{t("Your provider bills you directly. Use a billing-enabled project: free tiers may use content to improve products. The key is stored on the server only and is never shown again.", "Nhà cung cấp tính phí trực tiếp cho bạn. Hãy dùng dự án đã bật thanh toán: gói miễn phí có thể dùng nội dung để cải thiện sản phẩm. Khóa chỉ lưu trên máy chủ và không bao giờ hiển thị lại.")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={lbl}>
              {t("AI provider", "Nhà cung cấp AI")}
              <select
                value={value.provider} className={field}
                onChange={(e) => set({ provider: e.target.value as ProviderId, model: "", apiKey: "" })}
              >
                {PROVIDER_IDS.map((id) => <option key={id} value={id}>{PROVIDERS[id].label}</option>)}
              </select>
            </label>
            <label className={lbl}>
              {t("Model (optional)", "Mô hình (không bắt buộc)")}
              <input value={value.model} onChange={(e) => set({ model: e.target.value })} placeholder={PROVIDERS[value.provider].model} maxLength={64} autoComplete="off" spellCheck={false} className={field} />
            </label>
          </div>
          <label className={lbl}>
            <span>{t("API key", "Khóa API")}<Req /></span>
            <input
              type="password" value={value.apiKey ?? ""} onChange={(e) => set({ apiKey: e.target.value })} autoComplete="off" spellCheck={false}
              placeholder={savedHint ? t("Leave empty to keep the saved key", "Để trống để giữ khóa đã lưu") : t("Paste your API key", "Dán khóa API của bạn")} className={field}
            />
            <span className={hint}>{savedHint ? t(`Saved key ${savedHint}. Type a new key to replace it.`, `Khóa đã lưu ${savedHint}. Nhập khóa mới để thay thế.`) : t("Not saved yet.", "Chưa lưu.")}</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={runTest} disabled={testing || (!value.apiKey && !savedHint)}>{testing ? t("Testing…", "Đang thử…") : t("Test key", "Thử khóa")}</Button>
            <span role="status">
              {test && <Badge tone={test.ok ? "success" : "danger"}>{test.text}</Badge>}
            </span>
          </div>
        </>
      )}
    </fieldset>
  );
}
