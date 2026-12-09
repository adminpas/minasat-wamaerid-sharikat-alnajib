"use client";

import { useCallback, useEffect, useState } from "react";
import { CONDITION_LABEL, capacityLabel, formatSAR } from "@/lib/catalog";
import type { ConditionKey } from "@/db/schema";

type Deal = {
  id: number; productId: number;
  product: { id: number; nameAr: string; imageUrl: string; condition: ConditionKey; originAr: string; capacityKg: number; category: string; guaranteeMonths: number; price: number; brand: string } | null;
  startPrice: number; floorPrice: number; dropPerDay: number; currentPrice: number; nextPrice: number;
  daysRunning: number; daysLeft: number; discountPct: number; atFloor: boolean;
  reason: string; endsAt: string; watchers: number; status: string; soldPrice: number | null; soldTo: string;
};

/** Countdown to the next automatic price drop (midnight). */
function NextDrop() {
  const [t, setT] = useState("");
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const mid = new Date(now); mid.setHours(24, 0, 0, 0);
      const ms = mid.getTime() - now.getTime();
      const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
      setT(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    };
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, []);
  return <span className="font-mono font-black text-red-300">{t}</span>;
}

export default function ClearanceClient() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    const d = await fetch("/api/clearance", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (d?.deals) setDeals(d.deals);
  }, []);

  useEffect(() => {
    const id = setTimeout(load, 0);
    const t = setInterval(load, 60000);
    return () => { clearTimeout(id); clearInterval(t); };
  }, [load]);

  async function grab(d: Deal) {
    setBusy(d.id); setMsg(null);
    const r = await fetch("/api/clearance", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dealId: d.id, action: "buy" }),
    });
    const j = await r.json();
    setBusy(null);
    if (r.status === 401) { window.location.assign("/account?next=/clearance"); return; }
    if (!r.ok) return setMsg({ ok: false, text: j.error || "تعذر إتمام الطلب" });
    setMsg({ ok: true, text: j.message });
    load();
  }

  const live = deals.filter((d) => d.status === "live");
  const sold = deals.filter((d) => d.status === "sold").slice(0, 6);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8">
      <div className="text-center">
        <p className="text-xs font-black tracking-[0.3em] text-gold2">DAILY PRICE DROP</p>
        <h1 className="mt-1 text-2xl font-black md:text-3xl">📉 التصفية اليومية — السعر ينخفض كل يوم</h1>
        <p className="mx-auto mt-1 max-w-2xl text-sm text-white/60">
          معدات من مخزوننا بسعر <b className="text-red-300">ينخفض تلقائياً كل 24 ساعة</b> حتى تُباع.
          كلما انتظرت رخُص السعر — لكن قد يسبقك عميل آخر ويأخذها.
        </p>
      </div>

      {live.length > 0 && (
        <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/8 p-3 text-center">
          <span className="text-[12px] font-bold text-white/80">⏰ الانخفاض القادم بعد </span>
          <NextDrop />
        </div>
      )}

      {msg && (
        <div className={`fade-up mt-4 rounded-2xl p-4 text-center text-sm font-bold ${msg.ok ? "border border-price/35 bg-price/10 text-price" : "bg-red-500/15 text-red-300"}`}>
          {msg.ok ? "✅" : "❌"} {msg.text}
        </div>
      )}

      <div className="mt-5 space-y-4">
        {live.map((d) => {
          const total = d.startPrice - d.floorPrice;
          const done = d.startPrice - d.currentPrice;
          const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 100;
          return (
            <div key={d.id} className="panel overflow-hidden rounded-2xl">
              <div className="flex flex-col gap-3 p-4 sm:flex-row">
                {d.product && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={d.product.imageUrl} alt="" className="h-40 w-full rounded-xl object-cover sm:h-auto sm:w-40" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="badge-flash rounded bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">📉 السعر ينزل يومياً</span>
                    {d.product && <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold">{CONDITION_LABEL[d.product.condition]}</span>}
                    <span className="rounded bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold2">{d.reason}</span>
                  </div>
                  <h2 className="mt-1 text-[15px] font-black sm:text-lg">{d.product?.nameAr ?? "معدة"}</h2>
                  {d.product && (
                    <p className="text-[11px] text-white/50">
                      {d.product.brand} · {d.product.originAr} · {capacityLabel(d.product.category, d.product.capacityKg)} · ضمان {d.product.guaranteeMonths} شهر
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-baseline gap-2">
                    <span className="text-3xl font-black text-price">{formatSAR(d.currentPrice)}</span>
                    <span className="text-sm text-white/35 line-through">{formatSAR(d.startPrice)}</span>
                    <span className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-black text-white">-{d.discountPct}%</span>
                  </div>

                  {/* price journey bar */}
                  <div className="mt-2">
                    <div className="flex justify-between text-[9px] text-white/45">
                      <span>الحد الأدنى {formatSAR(d.floorPrice)}</span>
                      <span>البداية {formatSAR(d.startPrice)}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/8">
                      <div className="h-full rounded-full bg-gradient-to-l from-red-500 to-gold" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[10px]">
                    <div className="rounded-lg bg-bg p-1.5">
                      <div className="text-white/45">ينزل غداً إلى</div>
                      <div className="font-black text-red-300">{d.atFloor ? "وصل الحد" : formatSAR(d.nextPrice)}</div>
                    </div>
                    <div className="rounded-lg bg-bg p-1.5">
                      <div className="text-white/45">متبقٍ</div>
                      <div className="font-black text-gold2">{d.daysLeft} يوم</div>
                    </div>
                    <div className="rounded-lg bg-bg p-1.5">
                      <div className="text-white/45">يتابعونها</div>
                      <div className="font-black text-white">{d.watchers} 👀</div>
                    </div>
                  </div>

                  {d.atFloor && (
                    <div className="mt-2 rounded-lg bg-amber-500/12 p-2 text-[11px] font-bold text-amber-300">
                      ⚠️ وصل السعر لحده الأدنى — لن ينخفض أكثر. الفرصة الأخيرة.
                    </div>
                  )}

                  <div className="mt-3 grid grid-cols-[2fr_1fr] gap-2">
                    <button disabled={busy === d.id} onClick={() => grab(d)} className="btn-gold rounded-xl py-3 text-sm disabled:opacity-60">
                      {busy === d.id ? "..." : `🔒 ثبّت السعر الآن ${formatSAR(d.currentPrice)}`}
                    </button>
                    <button onClick={async () => { await fetch("/api/clearance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dealId: d.id, action: "watch" }) }); load(); }}
                      className="btn-ghost rounded-xl py-3 text-xs font-bold">👀 راقبها</button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {live.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/12 p-10 text-center">
            <div className="text-4xl">📉</div>
            <p className="mt-2 text-sm text-white/50">لا توجد عروض تصفية حالياً — تابعنا قريباً</p>
          </div>
        )}
      </div>

      {sold.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-black text-white/70">✅ بيعت مؤخراً</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {sold.map((d) => (
              <div key={d.id} className="panel flex items-center gap-2 rounded-xl p-2.5 opacity-70">
                {d.product && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={d.product.imageUrl} alt="" className="h-12 w-10 rounded object-cover grayscale" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11.5px] font-bold">{d.product?.nameAr}</div>
                  <div className="text-[10px] text-white/45">بيعت لـ {d.soldTo || "عميل"} بسعر {formatSAR(d.soldPrice ?? 0)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
