"use client";

import { useCallback, useEffect, useState } from "react";
import { CONDITION_LABEL, formatSAR } from "@/lib/catalog";
import type { ConditionKey } from "@/db/schema";

type Sug = {
  product: { id: number; nameAr: string; price: number; imageUrl: string; condition: ConditionKey; category: string };
  ageDays: number; suggestedFloor: number; suggestedDrop: number; cutPct: number;
};
type Deal = {
  id: number; product: { nameAr: string; imageUrl: string } | null;
  startPrice: number; floorPrice: number; dropPerDay: number; currentPrice: number;
  daysRunning: number; daysLeft: number; discountPct: number; atFloor: boolean;
  status: string; watchers: number; soldPrice: number | null; soldTo: string; reason: string;
};

export default function ClearanceManager() {
  const [sugs, setSugs] = useState<Sug[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [s, d] = await Promise.all([
      fetch("/api/clearance?suggest=1", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/clearance", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
    ]);
    setSugs(s.suggestions ?? []);
    setDeals(d.deals ?? []);
  }, []);

  useEffect(() => {
    const id = setTimeout(load, 0);
    return () => clearTimeout(id);
  }, [load]);

  async function start(s: Sug, days = 30) {
    setBusy(true);
    await fetch("/api/clearance", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: s.product.id, startPrice: s.product.price,
        floorPrice: s.suggestedFloor, dropPerDay: s.suggestedDrop, days,
        reason: s.ageDays > 60 ? "تصفية مخزون راكد" : "عرض تصفية",
      }),
    });
    setBusy(false);
    load();
  }

  const liveCount = deals.filter((d) => d.status === "live").length;
  const soldCount = deals.filter((d) => d.status === "sold").length;

  return (
    <div className="mt-6 space-y-5">
      <div className="panel rounded-2xl p-4">
        <h3 className="font-black text-gold2">📉 محرك التصفية اليومية</h3>
        <p className="mt-1 text-[11px] text-white/55">
          السعر ينخفض تلقائياً كل يوم حتى يصل الحد الأدنى — أقوى أداة لتصريف المخزون الراكد.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[["عروض نشطة", liveCount, "text-red-300"], ["تم بيعها", soldCount, "text-price"], ["مقترحات الذكاء", sugs.length, "text-gold2"]].map(([k, v, c]) => (
            <div key={String(k)} className="rounded-xl bg-bg p-2.5">
              <div className="text-[10px] text-white/45">{k}</div>
              <div className={`text-lg font-black ${c}`}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel rounded-2xl p-4">
        <h3 className="font-black text-gold2">🤖 الذكاء يقترح: أقدم المخزون أولاً</h3>
        <p className="mt-1 text-[11px] text-white/50">مرتبة حسب عمر القطعة وحالتها — كلما طال ركودها زاد الخصم المقترح.</p>
        <div className="mt-3 space-y-2">
          {sugs.map((s) => (
            <div key={s.product.id} className="flex flex-wrap items-center gap-2.5 rounded-xl bg-bg p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.product.imageUrl} alt="" className="h-12 w-11 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12px] font-bold">{s.product.nameAr}</div>
                <div className="text-[10px] text-white/45">
                  {CONDITION_LABEL[s.product.condition]} · في المخزن منذ {s.ageDays} يوم
                </div>
                <div className="mt-0.5 text-[10px]">
                  <span className="text-white/60">{formatSAR(s.product.price)}</span>
                  <span className="mx-1 text-white/30">→</span>
                  <span className="font-black text-price">{formatSAR(s.suggestedFloor)}</span>
                  <span className="mr-1 text-red-300">(-{s.cutPct}%)</span>
                  <span className="text-white/40">· ينزل {formatSAR(s.suggestedDrop)} يومياً</span>
                </div>
              </div>
              <div className="flex gap-1">
                <button disabled={busy} onClick={() => start(s, 30)} className="btn-gold rounded-lg px-3 py-1.5 text-[11px] disabled:opacity-60">ابدأ 30 يوم</button>
                <button disabled={busy} onClick={() => start(s, 14)} className="rounded-lg bg-white/8 px-3 py-1.5 text-[11px] font-bold">14 يوم</button>
              </div>
            </div>
          ))}
          {sugs.length === 0 && <div className="py-4 text-center text-[11px] text-white/40">لا توجد مقترحات حالياً</div>}
        </div>
      </div>

      <div className="panel rounded-2xl p-4">
        <h3 className="font-black text-gold2">📋 عروض التصفية ({deals.length})</h3>
        <div className="mt-3 space-y-2">
          {deals.map((d) => (
            <div key={d.id} className={`rounded-xl p-2.5 ${d.status === "sold" ? "bg-price/8" : "bg-bg"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`rounded px-1.5 py-0.5 text-[9px] font-black ${d.status === "live" ? "bg-red-600 text-white" : d.status === "sold" ? "bg-price text-bg" : "bg-white/10"}`}>
                      {d.status === "live" ? "نشط" : d.status === "sold" ? "تم البيع" : "منتهي"}
                    </span>
                    <span className="truncate text-[12px] font-bold">{d.product?.nameAr}</span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-white/50">
                    {formatSAR(d.startPrice)} → <b className="text-price">{formatSAR(d.currentPrice)}</b> (-{d.discountPct}%)
                    {d.status === "live" && ` · اليوم ${d.daysRunning} · متبقٍ ${d.daysLeft} يوم · ${d.watchers} متابع`}
                    {d.status === "sold" && ` · بيعت لـ ${d.soldTo}`}
                    {d.atFloor && d.status === "live" && " · ⚠️ عند الحد الأدنى"}
                  </div>
                </div>
                <button onClick={() => confirm("حذف العرض؟") && fetch(`/api/clearance?id=${d.id}`, { method: "DELETE" }).then(load)}
                  className="rounded bg-red-500/15 px-2 py-1 text-[10px] font-bold text-red-300">حذف</button>
              </div>
            </div>
          ))}
          {deals.length === 0 && <div className="py-4 text-center text-[11px] text-white/40">لا توجد عروض</div>}
        </div>
      </div>
    </div>
  );
}
