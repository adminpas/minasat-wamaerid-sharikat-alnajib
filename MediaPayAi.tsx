"use client";

import { useCallback, useEffect, useState } from "react";
import type { MediaAsset, PaymentSettings } from "@/db/schema";

export function MediaManager() {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/upload", { cache: "no-store" }).then((x) => x.json());
    setMedia(r.media ?? []);
  }, []);
  useEffect(() => {
    const id = setTimeout(load, 0);
    return () => clearTimeout(id);
  }, [load]);

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    setProgress(`جاري رفع ${files.length} ملف...`);
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("file", f));
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const d = await res.json();
    setBusy(false);
    setProgress(res.ok ? `✅ تم رفع ${d.files.length} ملف` : `❌ ${d.error}`);
    load();
  }

  return (
    <div className="mt-6 space-y-5">
      <div className="panel rounded-2xl p-5">
        <h3 className="font-black text-gold2">📱 الرفع من الهاتف أو الكمبيوتر</h3>
        <p className="mt-1 text-xs text-white/55">صوّر المعدة أو سجّل فيديو تشغيلها من جوالك وارفعه مباشرة، ثم استخدم الرابط في بطاقة المنتج.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <label className="cursor-pointer rounded-xl border border-dashed border-gold/40 bg-gold/5 p-4 text-center hover:bg-gold/10">
            <div className="text-2xl">📷</div>
            <div className="mt-1 text-xs font-black">التقاط صورة</div>
            <input type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => upload(e.target.files)} />
          </label>
          <label className="cursor-pointer rounded-xl border border-dashed border-gold/40 bg-gold/5 p-4 text-center hover:bg-gold/10">
            <div className="text-2xl">🎥</div>
            <div className="mt-1 text-xs font-black">تسجيل فيديو</div>
            <input type="file" accept="video/*" capture="environment" hidden onChange={(e) => upload(e.target.files)} />
          </label>
          <label className="cursor-pointer rounded-xl border border-dashed border-white/20 bg-bg p-4 text-center hover:bg-white/5">
            <div className="text-2xl">📁</div>
            <div className="mt-1 text-xs font-black">من المعرض / الملفات</div>
            <input type="file" accept="image/*,video/*" multiple hidden onChange={(e) => upload(e.target.files)} />
          </label>
        </div>
        {busy && <div className="mt-2 text-xs text-gold2">⏳ {progress}</div>}
        {!busy && progress && <div className="mt-2 text-xs text-white/60">{progress}</div>}
      </div>

      <div className="panel rounded-2xl p-5">
        <h3 className="font-black text-gold2">🗂️ مكتبة الوسائط ({media.length})</h3>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {media.map((m) => (
            <div key={m.id} className="group relative overflow-hidden rounded-lg bg-bg">
              {m.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="h-24 w-full object-cover" />
              ) : (
                <video src={m.url} className="h-24 w-full object-cover" muted />
              )}
              <div className="p-1.5">
                <div className="truncate text-[9px] text-white/50">{m.kind === "video" ? "🎥" : "🖼️"} {m.sizeKb}KB</div>
                <div className="mt-1 flex gap-1">
                  <button onClick={() => { navigator.clipboard.writeText(m.url); alert("تم نسخ الرابط: " + m.url); }} className="flex-1 rounded bg-white/10 py-1 text-[9px] font-bold">نسخ</button>
                  <button onClick={async () => { if (confirm("حذف؟")) { await fetch(`/api/upload?id=${m.id}`, { method: "DELETE" }); load(); } }} className="rounded bg-red-500/20 px-1.5 py-1 text-[9px] text-red-300">✕</button>
                </div>
              </div>
            </div>
          ))}
          {media.length === 0 && <div className="col-span-full py-6 text-center text-sm text-white/40">لا توجد وسائط بعد</div>}
        </div>
      </div>
    </div>
  );
}

export function PaymentManager() {
  const [s, setS] = useState<PaymentSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/payment-settings")
      .then((r) => r.json())
      .then((d) => { if (alive) setS(d.settings); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  async function save() {
    if (!s) return;
    setBusy(true);
    const r = await fetch("/api/payment-settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
    const d = await r.json();
    setS(d.settings);
    setBusy(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  if (!s) return <div className="mt-6 text-center text-white/40">...</div>;
  const set = <K extends keyof PaymentSettings>(k: K, v: PaymentSettings[K]) => setS({ ...s, [k]: v });

  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      <div className="panel rounded-2xl p-5">
        <h3 className="font-black text-gold2">🏦 حساب الشركة المعتمد للتحصيل</h3>
        <p className="mt-1 text-xs text-white/55">كل المدفوعات داخل النظام تُحوَّل لهذا الحساب — لا يمكن تعديله إلا من إدارة النظام.</p>
        <div className="mt-3 space-y-2">
          <L l="اسم المستفيد"><input className="input" value={s.beneficiaryName} onChange={(e) => set("beneficiaryName", e.target.value)} /></L>
          <L l="البنك"><input className="input" value={s.bankName} onChange={(e) => set("bankName", e.target.value)} /></L>
          <L l="رقم الآيبان IBAN"><input className="input font-mono" value={s.iban} onChange={(e) => set("iban", e.target.value)} /></L>
          <L l="رقم الحساب"><input className="input font-mono" value={s.accountNumber} onChange={(e) => set("accountNumber", e.target.value)} /></L>
          <L l="الرقم الضريبي"><input className="input font-mono" value={s.vatNumber} onChange={(e) => set("vatNumber", e.target.value)} /></L>
          <L l="نسبة الدفعة المقدمة %"><input type="number" min={10} max={100} className="input" value={s.depositPercent} onChange={(e) => set("depositPercent", Number(e.target.value))} /></L>
        </div>
      </div>

      <div className="panel h-fit rounded-2xl p-5">
        <h3 className="font-black text-gold2">⚙️ وسائل الدفع المفعّلة</h3>
        <div className="mt-3 space-y-2">
          {([["enableMada", "🏦 مدى mada"], ["enableApplePay", " Apple Pay"], ["enableTransfer", "🏧 تحويل بنكي"]] as const).map(([k, l]) => (
            <label key={k} className="flex items-center justify-between rounded-xl bg-bg p-3 text-sm">
              <span className="font-bold">{l}</span>
              <input type="checkbox" checked={s[k]} onChange={(e) => set(k, e.target.checked)} className="h-5 w-5 accent-[#c5a059]" />
            </label>
          ))}
          <label className="flex items-center justify-between rounded-xl border border-price/30 bg-price/10 p-3 text-sm">
            <span className="font-black text-price">✔ اعتماد الحساب للتحصيل</span>
            <input type="checkbox" checked={s.isApproved} onChange={(e) => set("isApproved", e.target.checked)} className="h-5 w-5 accent-[#10b981]" />
          </label>
        </div>
        <button disabled={busy} onClick={save} className="btn-gold mt-4 w-full rounded-xl py-3 disabled:opacity-60">
          {busy ? "جاري الحفظ..." : saved ? "✅ تم الحفظ" : "حفظ إعدادات الدفع"}
        </button>
      </div>
    </div>
  );
}

export function AiTools() {
  const [tab, setTab] = useState<"describe" | "diagnose" | "recommend">("describe");
  const [input, setInput] = useState("");
  const [out, setOut] = useState<{ text: string; bullets?: string[]; source: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/ai").then((r) => r.json()).then((d) => { if (alive) setEnabled(d.enabled); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  async function run() {
    setBusy(true);
    const r = await fetch("/api/ai", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task: tab, input, meta: tab === "describe" ? { nameAr: input } : undefined }),
    });
    setOut(await r.json());
    setBusy(false);
  }

  const PH: Record<string, string> = {
    describe: "اكتب اسم المعدة ومواصفاتها لتوليد وصف تسويقي ومميزات...",
    diagnose: "اكتب وصف العطل لتشخيصه فنياً...",
    recommend: "صف حجم المغسلة (مثال: 150 كجم يومياً، فندق 80 غرفة)...",
  };

  return (
    <div className="mt-6 space-y-4">
      <div className="panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-black text-gold2">🤖 أدوات الذكاء الاصطناعي</h3>
          <span className={`rounded px-2 py-1 text-[10px] font-black ${enabled ? "bg-price/20 text-price" : "bg-amber-500/20 text-amber-300"}`}>
            {enabled ? "● متصل بنموذج ذكاء متقدم" : "○ المحرك الخبير المدمج (يعمل بدون إنترنت)"}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {([["describe", "✍️ توليد وصف منتج"], ["diagnose", "🔧 تشخيص عطل"], ["recommend", "💡 اقتراح باقة"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => { setTab(k); setOut(null); }} className={`rounded-lg py-2 text-[11px] font-black ${tab === k ? "btn-gold" : "bg-bg text-white/60"}`}>{l}</button>
          ))}
        </div>
        <textarea rows={3} className="input mt-3" placeholder={PH[tab]} value={input} onChange={(e) => setInput(e.target.value)} />
        <button disabled={busy || !input} onClick={run} className="btn-gold mt-2 w-full rounded-xl py-2.5 text-sm disabled:opacity-50">
          {busy ? "⏳ جاري التوليد..." : "توليد بالذكاء الاصطناعي"}
        </button>
        {out && (
          <div className="fade-up mt-3 rounded-xl border border-gold/25 bg-gold/5 p-4">
            <p className="text-sm leading-relaxed">{out.text}</p>
            {out.bullets && <ul className="mt-2 space-y-1">{out.bullets.map((b, i) => <li key={i} className="text-xs text-white/75">• {b}</li>)}</ul>}
            <button onClick={() => { navigator.clipboard.writeText(`${out.text}\n${(out.bullets ?? []).join("\n")}`); alert("تم النسخ"); }} className="btn-ghost mt-3 rounded-lg px-3 py-1.5 text-[11px] font-bold">نسخ النص</button>
          </div>
        )}
      </div>
      {!enabled && (
        <div className="panel rounded-2xl p-4 text-xs text-white/55">
          💡 لتفعيل نموذج ذكاء اصطناعي متقدم، أضف متغير البيئة <span className="font-mono text-gold2">OPENAI_API_KEY</span>. بدونه يعمل النظام بالمحرك الخبير المدمج المتخصص في معدات المغاسل.
        </div>
      )}
    </div>
  );
}

function L({ l, children }: { l: string; children: React.ReactNode }) {
  return <label className="block text-xs"><span className="mb-1 block text-white/50">{l}</span>{children}</label>;
}
