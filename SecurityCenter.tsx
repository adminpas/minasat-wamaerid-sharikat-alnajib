"use client";

import { useCallback, useEffect, useState } from "react";

type Ev = { id: number; kind: string; severity: string; score: number; ip: string; path: string; detail: string; blocked: boolean; resolved: boolean; createdAt: string };
type Log = { id: number; actorType: string; actorId: string; action: string; entity: string; entityId: string; ip: string; createdAt: string };
type Blk = { id: number; value: string; type: string; reason: string; until: string | null };
type Data = {
  events: Ev[]; logs: Log[]; blocks: Blk[];
  stats: { total: number; blocked: number; critical: number; injection: number; phishing: number; bots: number; rateLimit: number; fraud: number; loginFail: number; health: number };
  selfTest: { tests: { name: string; pass: boolean; detail: string }[]; passed: number; total: number; score: number };
};

const KIND_AR: Record<string, string> = {
  injection: "🧬 حقن برمجي", phishing: "🎣 رابط وهمي", bot: "🤖 روبوت/فحص",
  rate_limit: "🚦 إغراق طلبات", fraud: "💰 احتيال", login_fail: "🔑 دخول فاشل", anomaly: "⚠️ سلوك شاذ",
};
const SEV: Record<string, string> = { low: "bg-white/10 text-white/60", medium: "bg-amber-500/20 text-amber-300", high: "bg-orange-500/20 text-orange-300", critical: "bg-red-600/25 text-red-300" };

export default function SecurityCenter() {
  const [d, setD] = useState<Data | null>(null);
  const [tab, setTab] = useState<"overview" | "events" | "audit" | "blocks">("overview");

  const load = useCallback(async () => {
    const r = await fetch("/api/security", { cache: "no-store" }).then((x) => x.json());
    if (!r.error) setD(r);
  }, []);
  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 20000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [load]);

  async function act(action: string, id: number) {
    await fetch("/api/security", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, id }) });
    load();
  }

  if (!d) return <div className="mt-6 text-center text-white/40">جاري تحميل مركز الأمن...</div>;
  const h = d.stats.health;
  const hColor = h >= 85 ? "#10b981" : h >= 60 ? "#eab308" : "#ef4444";

  return (
    <div className="mt-6 space-y-5">
      <div className="grid gap-3 md:grid-cols-[260px_1fr]">
        {/* health gauge */}
        <div className="panel rounded-2xl p-5 text-center">
          <div className="text-xs text-white/50">مؤشر صحة النظام الأمني</div>
          <div className="relative mx-auto mt-3 h-32 w-32">
            <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="3" />
              <circle cx="18" cy="18" r="15.9" fill="none" stroke={hColor} strokeWidth="3" strokeLinecap="round" strokeDasharray={`${h} 100`} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black" style={{ color: hColor }}>{h}</span>
              <span className="text-[10px] text-white/45">من 100</span>
            </div>
          </div>
          <div className="mt-2 text-xs font-bold" style={{ color: hColor }}>
            {h >= 85 ? "🛡️ النظام محمي" : h >= 60 ? "⚠️ يتطلب مراجعة" : "🚨 تهديدات نشطة"}
          </div>
        </div>

        {/* self test */}
        <div className="panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-gold2">🔬 الاختبار الذاتي لطبقات الحماية</h3>
            <span className={`rounded px-2 py-1 text-[11px] font-black ${d.selfTest.score === 100 ? "bg-price/20 text-price" : "bg-amber-500/20 text-amber-300"}`}>
              {d.selfTest.passed}/{d.selfTest.total} ناجح ({d.selfTest.score}%)
            </span>
          </div>
          <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {d.selfTest.tests.map((t) => (
              <div key={t.name} className="flex items-center justify-between rounded-lg bg-bg px-3 py-2 text-xs">
                <span className="font-bold">{t.pass ? "✅" : "❌"} {t.name}</span>
                <span className="text-[10px] text-white/45">{t.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 md:grid-cols-7">
        {[
          ["إجمالي الأحداث", d.stats.total, ""], ["تم حجبها", d.stats.blocked, "text-price"],
          ["خطورة عالية", d.stats.critical, "text-red-300"], ["حقن برمجي", d.stats.injection, ""],
          ["روابط وهمية", d.stats.phishing, ""], ["احتيال", d.stats.fraud, ""], ["دخول فاشل", d.stats.loginFail, ""],
        ].map(([k, v, c]) => (
          <div key={String(k)} className="panel rounded-xl p-3 text-center">
            <div className="text-[10px] text-white/45">{k}</div>
            <div className={`mt-1 text-xl font-black ${c}`}>{v}</div>
          </div>
        ))}
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-xl bg-panel p-1.5">
        {([["overview", "🛡️ الحماية"], ["events", `🚨 الأحداث (${d.events.length})`], ["audit", `📋 سجل العمليات (${d.logs.length})`], ["blocks", `🚫 المحظورون (${d.blocks.length})`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-black ${tab === k ? "btn-gold" : "text-white/60"}`}>{l}</button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="panel rounded-2xl p-5">
          <h3 className="font-black text-gold2">🛡️ طبقات الحماية العاملة</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["🔐", "تشفير كلمات المرور", "scrypt + salt عشوائي لكل مستخدم"],
              ["🧬", "صد الحقن البرمجي", "SQLi / XSS / أوامر النظام / اجتياز المسارات"],
              ["🚦", "تحديد معدل الطلبات", "نافذة منزلقة لكل IP ومسار مع حظر تلقائي"],
              ["🎣", "كشف الروابط الوهمية", "روابط مختصرة، homograph، IP مباشر، HTTP"],
              ["💰", "كشف الاحتيال المالي", "تحليل سلوكي للطلبات وعمر الحساب والتكرار"],
              ["🤖", "حجب أدوات الاختراق", "sqlmap / nikto / nmap / hydra وغيرها"],
              ["📜", "رؤوس أمان صارمة", "CSP، HSTS، منع التضمين، منع كشف النوع"],
              ["📋", "سجل تدقيق كامل", "توثيق كل عملية حساسة بالمستخدم والـIP"],
              ["🔒", "عزل المدفوعات", "حساب التحصيل يعدّله مدير النظام فقط"],
            ].map(([i, t, s]) => (
              <div key={t} className="rounded-xl bg-bg p-3">
                <div className="text-sm font-black">{i} {t}</div>
                <div className="mt-1 text-[11px] text-white/55">{s}</div>
                <div className="mt-1 text-[10px] font-bold text-price">● نشط</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "events" && (
        <div className="panel rounded-2xl p-4">
          {d.events.length === 0 && <div className="py-8 text-center text-sm text-white/40">✅ لا توجد تهديدات مسجلة</div>}
          <div className="space-y-2">
            {d.events.map((e) => (
              <div key={e.id} className={`rounded-xl bg-bg p-3 text-sm ${e.resolved ? "opacity-50" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className={`rounded px-2 py-0.5 text-[10px] font-black ${SEV[e.severity]}`}>{e.severity}</span>
                    <span className="mr-2 text-xs font-bold">{KIND_AR[e.kind] ?? e.kind}</span>
                    {e.blocked && <span className="mr-1 rounded bg-red-600/25 px-1.5 py-0.5 text-[9px] font-black text-red-300">محجوب</span>}
                    <div className="mt-1 text-xs text-white/70">{e.detail}</div>
                    <div className="mt-0.5 text-[10px] text-white/40">IP {e.ip} · {e.path} · خطورة {e.score}% · {new Date(e.createdAt).toLocaleString("ar-SA")}</div>
                  </div>
                  {!e.resolved && <button onClick={() => act("resolve", e.id)} className="rounded bg-white/10 px-2.5 py-1 text-[11px] font-bold">معالجة</button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "audit" && (
        <div className="panel overflow-x-auto rounded-2xl p-4">
          <table className="w-full min-w-[640px] text-xs">
            <thead className="text-white/50"><tr><th className="p-2 text-right">الوقت</th><th className="p-2 text-right">المنفّذ</th><th className="p-2 text-right">العملية</th><th className="p-2 text-right">الكيان</th><th className="p-2 text-right">IP</th></tr></thead>
            <tbody>
              {d.logs.map((l) => (
                <tr key={l.id} className="border-t border-white/5">
                  <td className="p-2 text-white/50">{new Date(l.createdAt).toLocaleString("ar-SA")}</td>
                  <td className="p-2 font-bold">{l.actorType}{l.actorId && ` #${l.actorId}`}</td>
                  <td className="p-2 font-mono text-gold2">{l.action}</td>
                  <td className="p-2">{l.entity} {l.entityId}</td>
                  <td className="p-2 font-mono text-white/45">{l.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {d.logs.length === 0 && <div className="py-6 text-center text-sm text-white/40">لا توجد عمليات مسجلة</div>}
        </div>
      )}

      {tab === "blocks" && (
        <div className="panel rounded-2xl p-4">
          {d.blocks.length === 0 && <div className="py-8 text-center text-sm text-white/40">لا توجد عناوين محظورة</div>}
          <div className="space-y-2">
            {d.blocks.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-xl bg-bg p-3 text-sm">
                <div>
                  <span className="font-mono font-black text-red-300">{b.value}</span>
                  <div className="text-[11px] text-white/55">{b.reason}</div>
                  {b.until && <div className="text-[10px] text-white/40">حتى {new Date(b.until).toLocaleString("ar-SA")}</div>}
                </div>
                <button onClick={() => act("unblock", b.id)} className="rounded bg-white/10 px-3 py-1.5 text-[11px] font-bold">رفع الحظر</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
