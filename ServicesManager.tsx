"use client";

import { useCallback, useEffect, useState } from "react";
import type { Service, SiteSettings } from "@/db/schema";

const ICONS = ["🛠️", "🚛", "⏳", "🧾", "⚙️", "🎓", "💬", "🏨", "🧺", "🔧", "📦", "🚿", "🧴", "🔥", "💡", "📞", "🛡️", "⭐", "🏆", "📋"];
const COLORS = ["#c5a059", "#10b981", "#3b82f6", "#a855f7", "#f97316", "#ef4444", "#06b6d4", "#eab308", "#25D366", "#64748b"];

export function ServicesManager() {
  const [rows, setRows] = useState<Service[]>([]);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ label: "", key: "", icon: "🛠️", href: "/maintenance", color: "#c5a059", kind: "service", description: "", sortOrder: 99 });
  const [editId, setEditId] = useState<number | null>(null);

  const load = useCallback(async () => {
    const d = await fetch("/api/services", { cache: "no-store" }).then((r) => r.json());
    setRows(d.services ?? []);
  }, []);
  useEffect(() => {
    const id = setTimeout(load, 0);
    return () => clearTimeout(id);
  }, [load]);

  async function api(method: string, body?: unknown, qs = "") {
    setBusy(true);
    const r = await fetch(`/api/services${qs}`, {
      method, headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    setBusy(false);
    if (!r.ok) { alert((await r.json().catch(() => ({}))).error || "خطأ"); return false; }
    await load();
    return true;
  }

  async function save() {
    if (!f.label) return alert("اسم الخدمة مطلوب");
    const ok = editId ? await api("PATCH", { id: editId, ...f }) : await api("POST", f);
    if (ok) { setF({ label: "", key: "", icon: "🛠️", href: "/maintenance", color: "#c5a059", kind: "service", description: "", sortOrder: 99 }); setEditId(null); }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
      <div className="panel h-fit rounded-2xl p-5">
        <h3 className="font-black text-gold2">{editId ? "✏️ تعديل الخدمة" : "➕ إضافة خدمة جديدة"}</h3>
        <p className="mt-1 text-xs text-white/55">تظهر فوراً في شريط الخدمات المتحرك بالواجهة.</p>
        <div className="mt-3 space-y-2">
          <input className="input" placeholder="اسم الخدمة *" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
          <input className="input" placeholder="الرابط عند الضغط (/maintenance)" value={f.href} onChange={(e) => setF({ ...f, href: e.target.value })} />
          <input className="input" placeholder="وصف مختصر (اختياري)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
              <option value="service">خدمة</option>
              <option value="section">قسم</option>
            </select>
            <input type="number" className="input" placeholder="الترتيب" value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: Number(e.target.value) })} />
          </div>
          <div>
            <div className="text-xs text-white/50">الأيقونة</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {ICONS.map((i) => (
                <button key={i} onClick={() => setF({ ...f, icon: i })} className={`rounded-lg px-2 py-1 text-lg ${f.icon === i ? "bg-gold/25 ring-1 ring-gold" : "bg-bg"}`}>{i}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs text-white/50">اللون</div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {COLORS.map((c) => (
                <button key={c} onClick={() => setF({ ...f, color: c })} aria-label={c}
                  className={`h-7 w-7 rounded-full ${f.color === c ? "ring-2 ring-white" : ""}`} style={{ background: c }} />
              ))}
            </div>
          </div>
          {/* live preview */}
          <div className="rounded-lg bg-bg p-3 text-center">
            <div className="text-[10px] text-white/45">معاينة</div>
            <span className="mx-auto mt-1 flex h-12 w-12 items-center justify-center rounded-full text-xl"
              style={{ background: `${f.color}22`, border: `1px solid ${f.color}66` }}>{f.icon}</span>
            <div className="mt-1 text-[11px] font-bold">{f.label || "اسم الخدمة"}</div>
          </div>
          <div className="flex gap-2">
            <button disabled={busy} onClick={save} className="btn-gold flex-1 rounded-xl py-2.5 text-sm disabled:opacity-60">
              {editId ? "حفظ التعديل" : "إضافة الخدمة"}
            </button>
            {editId && <button onClick={() => { setEditId(null); setF({ label: "", key: "", icon: "🛠️", href: "/maintenance", color: "#c5a059", kind: "service", description: "", sortOrder: 99 }); }} className="btn-ghost rounded-xl px-4 text-sm font-bold">إلغاء</button>}
          </div>
        </div>
      </div>

      <div className="panel rounded-2xl p-5">
        <h3 className="font-black text-gold2">⚡ الخدمات المعروضة ({rows.length})</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {rows.map((s) => (
            <div key={s.id} className={`flex items-center gap-2 rounded-xl bg-bg p-2.5 ${!s.isActive ? "opacity-40" : ""}`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg"
                style={{ background: `${s.color}22`, border: `1px solid ${s.color}66` }}>{s.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-black">{s.label}</div>
                <div className="truncate text-[9px] text-white/45">{s.href} · ترتيب {s.sortOrder}</div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button onClick={() => { setEditId(s.id); setF({ label: s.label, key: s.key, icon: s.icon, href: s.href, color: s.color, kind: s.kind, description: s.description, sortOrder: s.sortOrder }); window.scrollTo({ top: 200, behavior: "smooth" }); }}
                  className="rounded bg-white/10 px-2 py-1 text-[10px] font-bold">تعديل</button>
                <button onClick={() => api("PATCH", { id: s.id, isActive: !s.isActive })} className="rounded bg-white/10 px-2 py-1 text-[10px] font-bold">{s.isActive ? "إخفاء" : "إظهار"}</button>
                <button onClick={() => confirm(`حذف «${s.label}»؟`) && api("DELETE", undefined, `?id=${s.id}`)} className="rounded bg-red-500/20 px-2 py-1 text-[10px] font-bold text-red-300">حذف</button>
              </div>
            </div>
          ))}
          {rows.length === 0 && <div className="col-span-full py-6 text-center text-sm text-white/40">لا توجد خدمات</div>}
        </div>
      </div>
    </div>
  );
}

export function SiteSettingsManager() {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/site-settings").then((r) => r.json()).then((d) => { if (alive) setS(d.settings); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  async function save() {
    if (!s) return;
    setBusy(true);
    const r = await fetch("/api/site-settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
    const d = await r.json();
    if (d.settings) setS(d.settings);
    setBusy(false); setSaved(true); setTimeout(() => setSaved(false), 2500);
  }

  if (!s) return <div className="text-center text-white/40">...</div>;
  const set = (k: keyof SiteSettings, v: string) => setS({ ...s, [k]: v });
  const field = (l: string, k: keyof SiteSettings, ph?: string) => (
    <label className="block text-xs">
      <span className="mb-1 block text-white/50">{l}</span>
      <input className="input" value={String(s[k] ?? "")} placeholder={ph} onChange={(e) => set(k, e.target.value)} />
    </label>
  );

  return (
    <div className="panel rounded-2xl p-5">
      <h3 className="font-black text-gold2">🏢 بيانات الشركة والموقع</h3>
      <p className="mt-1 text-xs text-white/55">تنعكس مباشرة على الواجهة والفواتير وتطبيق الجوال.</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {field("اسم الشركة", "companyName")}
        {field("الشعار الفرعي", "tagline")}
        {field("الهاتف", "phone")}
        {field("واتساب (بصيغة دولية)", "whatsapp", "966555000000")}
        {field("المدينة", "city")}
        {field("عنوان المستودع", "warehouseAddress")}
      </div>
      <label className="mt-3 block text-xs"><span className="mb-1 block text-white/50">نص الشريط المتحرك</span>
        <textarea rows={2} className="input" value={s.marqueeText} onChange={(e) => set("marqueeText", e.target.value)} placeholder="اتركه فارغاً للنص الافتراضي" /></label>
      <button disabled={busy} onClick={save} className="btn-gold mt-4 w-full rounded-xl py-3 disabled:opacity-60">
        {busy ? "جاري الحفظ..." : saved ? "✅ تم الحفظ" : "حفظ بيانات الشركة"}
      </button>
    </div>
  );
}
