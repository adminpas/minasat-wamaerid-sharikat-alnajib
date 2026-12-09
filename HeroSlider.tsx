"use client";

import { useEffect, useState } from "react";
import type { PublicProduct } from "@/lib/data";
import { CONDITION_LABEL, capacityLabel, formatSAR, posterFx } from "@/lib/catalog";
import { qualityOf, ratingOf } from "./ProductCard";
import SmartImage from "./SmartImage";

export default function HeroSlider({
  items,
  onOpen,
  favorites,
  toggleFavorite,
}: {
  items: PublicProduct[];
  onOpen: (p: PublicProduct) => void;
  favorites: number[];
  toggleFavorite: (id: number) => void;
}) {
  const [i, setI] = useState(0);
  const p = items[i];

  useEffect(() => {
    if (items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 7000);
    return () => clearInterval(t);
  }, [items.length]);

  useEffect(() => {
    if (i >= items.length) {
      const id = setTimeout(() => setI(0), 0);
      return () => clearTimeout(id);
    }
  }, [items.length, i]);
  if (!p) return null;

  const fav = favorites.includes(p.id);

  return (
    <div className="relative h-[380px] w-full overflow-hidden bg-panel2 sm:h-[460px] lg:h-[560px]">
      {items.map((it, idx) => (
        <div key={it.id} className={`absolute inset-0 transition-opacity duration-1000 ${idx === i ? "opacity-100" : "opacity-0"}`}>
          <SmartImage src={it.imageUrl} alt={it.nameAr} category={it.category} loading="eager" style={posterFx(it.id)} className="kenburns h-full w-full object-cover" />
        </div>
      ))}
      {/* cinematic gradients */}
      <div className="absolute inset-0 bg-gradient-to-l from-bg via-bg/75 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/20 to-bg/50" />

      <div className="absolute inset-0 flex flex-col justify-end px-4 pb-14 sm:justify-center sm:px-8 sm:pb-0 lg:px-14">
        <div className="max-w-2xl">
          {/* quality / rating chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-gold px-2 py-0.5 text-[10px] font-black text-bg">{qualityOf(p)} UHD</span>
            <span className="rounded border border-white/25 px-2 py-0.5 text-[10px] font-bold text-white/85">فيديو تشغيل حي</span>
            <span className="rounded border border-white/25 px-2 py-0.5 text-[10px] font-bold text-white/85">ضمان {p.guaranteeMonths} شهر</span>
            <span className="flex items-center gap-0.5 text-[11px] font-black text-amber-400">{ratingOf(p)} ★</span>
          </div>

          <p className="mt-2 text-[11px] font-black text-gold2 sm:text-xs">
            {CONDITION_LABEL[p.condition]} · {p.subcategoryAr.split(" (")[0]} · {p.originAr}
          </p>

          <h2 className="text-shadow-hero mt-1 text-[26px] font-black leading-[1.1] sm:text-5xl lg:text-6xl">{p.nameAr}</h2>

          <p className="mt-2 hidden max-w-xl text-[13px] leading-relaxed text-white/70 sm:block">{p.description}</p>
          <p className="mt-1 text-[11px] text-white/50">
            {capacityLabel(p.category, p.capacityKg)} · {p.power} · {p.weightKg} كجم
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button onClick={() => onOpen(p)} className="hero-cta flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-black sm:px-8 sm:text-base">
              ▶ شاهد العرض الآن
            </button>
            <button
              onClick={() => toggleFavorite(p.id)}
              aria-label="قائمتي"
              className={`flex h-11 w-11 items-center justify-center rounded-full border text-lg transition ${
                fav ? "border-gold bg-gold text-bg" : "border-white/30 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              {fav ? "✓" : "☆"}
            </button>
            <button onClick={() => onOpen(p)} aria-label="التفاصيل" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-lg text-white hover:bg-white/20">
              ⓘ
            </button>
            <div className="rounded-lg bg-black/55 px-4 py-2 backdrop-blur">
              <div className="text-[9px] text-white/50">السعر الصافي</div>
              <div className="text-xl font-black text-price sm:text-2xl">{formatSAR(p.price)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* rank badge like "رقم 1 الأكثر مشاهدة" */}
      <div className="absolute bottom-6 left-4 hidden rounded-lg border border-gold/40 bg-black/70 px-3 py-2 text-center backdrop-blur sm:block">
        <div className="text-[9px] text-white/60">الأكثر طلباً اليوم</div>
        <div className="text-xl font-black text-gold2">رقم {i + 1}</div>
      </div>

      {/* dots */}
      <div className="absolute bottom-4 right-4 flex gap-1.5">
        {items.map((_, idx) => (
          <button key={idx} onClick={() => setI(idx)} aria-label={`شريحة ${idx + 1}`}
            className={`h-1 rounded-full transition-all ${idx === i ? "w-7 bg-gold" : "w-3 bg-white/35 hover:bg-white/60"}`} />
        ))}
      </div>
    </div>
  );
}
