"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { PublicProduct } from "@/lib/data";
import type { ConditionKey, Ad, NewsItem } from "@/db/schema";
import { CAPACITIES, CONDITION_LABEL, CONDITIONS, GUARANTEES, ORIGINS, formatSAR, posterFx } from "@/lib/catalog";
import type { UiCategory, UiService } from "@/lib/taxonomy";
import ProductCard, { qualityOf } from "./ProductCard";
import SmartImage from "./SmartImage";
import ProductModal from "./ProductModal";
import HeroSlider from "./HeroSlider";
import AdsCarousel from "./AdsCarousel";
import ServiceIconBar from "./ServiceIconBar";

type Filters = { origin: string | null; capacity: number | null; guarantee: number | null };
const empty: Filters = { origin: null, capacity: null, guarantee: null };

/** Industrial section titles per main category. */
const SECTION_META: Record<string, { title: string; badge: string }> = {
  washers: { title: "قسم الغسالات", badge: "إيطالي وأمريكي" },
  dryers: { title: "قسم النشافات", badge: "حرارة وغاز" },
  carpet: { title: "قسم خطوط السجاد", badge: "خطوط كاملة" },
  presses: { title: "قسم المكابس", badge: "بخار وتشطيب" },
  boilers: { title: "قسم المراجل والغلايات", badge: "ضغط وبخار" },
  belts: { title: "قسم السيور المتحركة", badge: "نقل وفرز" },
};

/** Fallback title for any admin-created category. */
const sectionTitle = (key: string, nameAr: string) =>
  SECTION_META[key]?.title ?? (nameAr.startsWith("قسم") ? nameAr : `قسم ${nameAr}`);

/** Streaming-style row header: accent bar + title (right), controls (left). */
function RowHead({
  title, subtitle, icon, onScroll, href, count, badge,
}: {
  title: string; subtitle?: string; icon?: string; onScroll: (d: number) => void;
  href?: string; count?: number; badge?: string;
}) {
  const nav = "flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-lg text-white/65 transition hover:border-gold/50 hover:bg-white/10 hover:text-white";
  return (
    <div className="mb-3 flex items-start justify-between gap-3 border-b border-white/5 pb-2">
      {/* controls (left in RTL) */}
      <div className="order-2 flex shrink-0 items-center gap-1.5">
        <button onClick={() => onScroll(1)} aria-label="التالي" className={nav}>›</button>
        {count ? (
          <span className="flex h-9 min-w-[42px] items-center justify-center rounded-xl border border-white/12 bg-white/5 px-2 text-[13px] font-black text-white/80">
            {count}
          </span>
        ) : null}
        <button onClick={() => onScroll(-1)} aria-label="السابق" className={nav}>‹</button>
        {badge && (
          <span className="hidden rounded-xl bg-gradient-to-l from-red-600 to-red-500 px-2.5 py-2 text-center text-[10px] font-black leading-tight text-white shadow-lg sm:block">
            {badge}
          </span>
        )}
      </div>

      {/* title (right in RTL) */}
      <div className="order-1 min-w-0 flex-1 text-right">
        <h3 className="flex flex-wrap items-center justify-end gap-1.5 text-[15px] font-black leading-snug sm:text-[19px]">
          <span>{title}</span>
          {icon && <span className="text-lg sm:text-xl">{icon}</span>}
        </h3>
        {subtitle && <p className="mt-0.5 text-[11px] leading-snug text-white/50 sm:text-[12.5px]">{subtitle}</p>}
        {href && (
          <Link href={href} className="mt-1 inline-block text-[11px] font-bold text-gold2 hover:underline">عرض الكل ›</Link>
        )}
      </div>
    </div>
  );
}

function Row({
  title, subtitle, icon, products, onOpen, ranked, favorites, onFavorite, href, total, badge,
}: {
  title: string; subtitle?: string; icon?: string; products: PublicProduct[];
  onOpen: (p: PublicProduct) => void; ranked?: boolean;
  favorites: number[]; onFavorite: (id: number) => void;
  href?: string; total?: number; badge?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: "smooth" });
  if (products.length === 0) return null;
  const count = total ?? products.length;
  return (
    <section className="mt-6">
      <RowHead title={title} subtitle={subtitle} icon={icon} onScroll={scroll} href={href} count={count} badge={badge} />
      <div ref={ref} className={`no-scrollbar flex snap-x overflow-x-auto pb-1 ${ranked ? "gap-5 pr-4 sm:gap-7" : "gap-2.5"}`}>
        {products.map((p, i) => (
          <ProductCard key={p.id} product={p} onOpen={onOpen} rank={ranked ? i + 1 : undefined}
            favorite={favorites.includes(p.id)} onFavorite={onFavorite} />
        ))}
        {href && count > products.length && (
          <Link href={href} className="card flex w-[126px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gold/40 bg-panel text-center sm:w-[150px] md:w-[168px]">
            <span className="text-3xl text-gold">＋</span>
            <span className="text-[12px] font-black text-gold2">عرض الكل</span>
            <span className="text-[10px] text-white/50">{count} قطعة</span>
          </Link>
        )}
      </div>
    </section>
  );
}

/** Landscape cards with a progress bar — "متابعة المشاهدة". */
function ContinueRow({ products, onOpen }: { products: PublicProduct[]; onOpen: (p: PublicProduct) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: "smooth" });
  if (products.length === 0) return null;
  return (
    <section className="mt-6">
      <RowHead title="تابع استعراض المعدات" icon="📺" onScroll={scroll} />
      <div ref={ref} className="no-scrollbar flex snap-x gap-3 overflow-x-auto pb-1">
        {products.map((p) => {
          const pct = 25 + ((p.id * 13) % 60);
          return (
            <button key={p.id} onClick={() => onOpen(p)} className="card relative w-[220px] shrink-0 snap-start overflow-hidden rounded-xl bg-panel text-right sm:w-[260px]">
              <div className="relative aspect-video overflow-hidden bg-panel2">
                <SmartImage src={p.imageUrl} alt={p.nameAr} category={p.category} style={posterFx(p.id)} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 to-transparent" />
                <span className="absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-black text-gold2">{qualityOf(p)}</span>
                <span className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/95 text-lg text-bg">▶</span>
                </span>
                <div className="absolute inset-x-2 bottom-2">
                  <div className="truncate text-[12px] font-black text-white">{p.nameAr}</div>
                  <div className="text-[9px] text-white/60">{p.condition === "new" ? "جديد كرت" : "مجدد"} · {formatSAR(p.price)}</div>
                </div>
              </div>
              <div className="h-[3px] w-full bg-white/10">
                <div className="h-full bg-gold" style={{ width: `${pct}%` }} />
              </div>
              <div className="px-2 py-1.5 text-[9px] text-white/45">تم استعراض {pct}% من المواصفات</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function HomeShowcase({
  initialProducts, ads = [], news = [], categories = [], services = [],
}: {
  initialProducts: PublicProduct[]; ads?: Ad[]; news?: NewsItem[];
  categories?: UiCategory[]; services?: UiService[];
}) {
  const CATEGORIES = categories;
  const [products, setProducts] = useState(initialProducts);
  const [condition, setCondition] = useState<ConditionKey>("new");
  const [open, setOpen] = useState<PublicProduct | null>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [f, setF] = useState<Filters>(empty);
  const [q, setQ] = useState("");
  const [favorites, setFavorites] = useState<number[]>([]);

  useEffect(() => {
    const id = setTimeout(() => setFavorites(JSON.parse(localStorage.getItem("lx_favorites") || "[]")), 0);
    return () => clearTimeout(id);
  }, []);
  const onFavorite = useCallback((id: number) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem("lx_favorites", JSON.stringify(next));
      return next;
    });
  }, []);

  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const r = await fetch("/api/products?status=1", { cache: "no-store" });
        const d = await r.json();
        if (!Array.isArray(d.status)) return;
        const map = new Map<number, { reserved: boolean; isSold: boolean; reservedUntilIso: string | null }>(
          d.status.map((x: { id: number; reserved: boolean; isSold: boolean; reservedUntilIso: string | null }) => [x.id, x]),
        );
        setProducts((prev) => prev.map((p) => {
          const st = map.get(p.id);
          return st ? { ...p, reserved: st.reserved, isSold: st.isSold, reservedUntilIso: st.reservedUntilIso } : p;
        }));
      } catch {}
    }, 30000);
    return () => clearInterval(t);
  }, []);

  const onUpdated = useCallback((p: PublicProduct) => {
    setProducts((prev) => prev.map((x) => (x.id === p.id ? p : x)));
    setOpen(p);
  }, []);

  const pool = useMemo(
    () => products.filter((p) =>
      p.condition === condition && (!cat || p.category === cat) &&
      (!f.origin || p.origin === f.origin) && (!f.capacity || p.capacityKg === f.capacity) &&
      (!f.guarantee || p.guaranteeMonths === f.guarantee) &&
      (!q || p.nameAr.includes(q) || p.nameEn.toLowerCase().includes(q.toLowerCase()) || p.brand.toLowerCase().includes(q.toLowerCase()))),
    [products, condition, cat, f, q],
  );

  const hero = useMemo(() => {
    const s = pool.filter((p) => p.isSpotlight && !p.isSold);
    return (s.length ? s : pool).slice(0, 6);
  }, [pool]);

  const favItems = products.filter((p) => favorites.includes(p.id));
  const counts = Object.fromEntries(CONDITIONS.map((c) => [c, products.filter((p) => p.condition === c).length])) as Record<string, number>;
  const chip = (a: boolean) => `chip rounded-full px-2.5 py-1 text-[11px] font-bold ${a ? "chip-active" : ""}`;
  const activeCats = cat ? CATEGORIES.filter((c) => c.key === cat) : CATEGORIES;

  return (
    <div className="pb-10">
      <HeroSlider items={hero} onOpen={setOpen} favorites={favorites} toggleFavorite={onFavorite} />

      {/* section switch + search, overlapping the hero like streaming apps */}
      <div className="relative z-10 -mt-6 px-4 md:px-8">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-panel/95 p-2 backdrop-blur-xl">
          {CONDITIONS.map((c) => (
            <button key={c} onClick={() => setCondition(c)}
              className={`min-w-[104px] flex-1 rounded-lg px-2 py-2.5 text-[11px] font-black transition sm:text-[13px] ${condition === c ? "btn-gold" : "bg-white/[0.04] text-white/65 hover:bg-white/10"}`}>
              {CONDITION_LABEL[c]} <span className="opacity-70">({counts[c] ?? 0})</span>
            </button>
          ))}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 ابحث عن معدة أو ماركة..."
            className="w-full rounded-lg bg-bg px-3 py-2.5 text-xs text-white outline-none placeholder:text-white/35 focus:ring-1 focus:ring-gold sm:w-56" />
        </div>
      </div>

      <ServiceIconBar services={services} />
      <AdsCarousel ads={ads} />

      {/* quick filters */}
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-lg bg-panel/60 p-2">
          <span className="shrink-0 text-[11px] font-black text-gold2">🌍</span>
          {ORIGINS.map((o) => <button key={o.key} onClick={() => setF({ ...f, origin: f.origin === o.key ? null : o.key })} className={chip(f.origin === o.key)}>{o.nameAr}</button>)}
          <span className="mr-1 shrink-0 text-[11px] font-black text-gold2">🧺</span>
          {CAPACITIES.map((c) => <button key={c} onClick={() => setF({ ...f, capacity: f.capacity === c ? null : c })} className={chip(f.capacity === c)}>{c}</button>)}
          <span className="mr-1 shrink-0 text-[11px] font-black text-gold2">🛡️</span>
          {GUARANTEES.map((g) => <button key={g.months} onClick={() => setF({ ...f, guarantee: f.guarantee === g.months ? null : g.months })} className={chip(f.guarantee === g.months)}>{g.nameAr}</button>)}
          {(f.origin || f.capacity || f.guarantee || cat || q) && (
            <button onClick={() => { setF(empty); setCat(null); setQ(""); }} className="chip shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold text-red-300">✕ مسح</button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        {favItems.length > 0 && <Row title="قائمتي" icon="⭐" products={favItems} onOpen={setOpen} favorites={favorites} onFavorite={onFavorite} />}

        <Row title="الأعلى طلباً هذا الأسبوع" icon="🔥" subtitle="أكثر المعدات طلباً من أصحاب المغاسل والفنادق" ranked products={[...pool].sort((a, b) => b.capacityKg - a.capacityKg).slice(0, 10)} onOpen={setOpen} favorites={favorites} onFavorite={onFavorite} />
        <ContinueRow products={pool.slice(0, 10)} onOpen={setOpen} />
        <Row title={`وصل حديثاً — ${CONDITION_LABEL[condition]}`} icon="🆕" subtitle="أحدث ما وصل مستودع جدة الرئيسي" products={pool.slice(0, 20)} onOpen={setOpen} favorites={favorites} onFavorite={onFavorite} />
        <Row title="عروض وخصومات" icon="💸" subtitle="أسعار مخفّضة لفترة محدودة" products={pool.filter((p) => p.oldPrice)} onOpen={setOpen} favorites={favorites} onFavorite={onFavorite} />

        {activeCats.map((c) => {
          const items = pool.filter((p) => p.category === c.key);
          if (!items.length) return null;
          return (
            <div key={c.key} id={c.key} className="mt-10 scroll-mt-24">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-black md:text-2xl">
                  <span>{c.icon}</span>
                  <span>{sectionTitle(c.key, c.nameAr)}</span>
                  <span className="text-stroke hidden text-base font-black uppercase md:inline">{c.nameEn}</span>
                </h2>
                <Link href={`/section/${c.key}?c=${condition}`} className="rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-bold text-gold2 hover:bg-white/10">
                  كل {items.length} قطعة ›
                </Link>
              </div>
              <p className="mb-1 text-[11px] text-white/45 sm:text-[12.5px]">
                {c.subcategories.map((s) => s.nameAr.split(" (")[0]).join(" · ")}
              </p>
              {c.subcategories.map((s) => {
                const subItems = items.filter((p) => p.subcategory === s.key);
                const origins = [...new Set(subItems.map((p) => p.originAr))].slice(0, 2).join(" و");
                return (
                  <div key={s.key}>
                    <Row title={s.nameAr.split(" (")[0]} icon={c.icon}
                      subtitle={`${subItems.length} قطعة متاحة · ${origins || SECTION_META[c.key]?.badge || ""}`}
                      badge={origins || SECTION_META[c.key]?.badge}
                      products={subItems.slice(0, 18)} total={subItems.length}
                      href={`/section/${s.key}?c=${condition}`} onOpen={setOpen} favorites={favorites} onFavorite={onFavorite} />
                    {s.secondary.length > 0 && (
                      <div className="no-scrollbar mt-1.5 flex gap-1.5 overflow-x-auto border-r-2 border-gold/40 pr-2">
                        {s.secondary.map((secondary) => {
                          const n = subItems.filter((p) => p.secondaryCategory === secondary.key).length;
                          return (
                            <Link key={secondary.key} href={`/section/${secondary.key}?c=${condition}`}
                              className="chip shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold">
                              {secondary.nameAr} {n > 0 ? `(${n})` : ""}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}

        {pool.length === 0 && (
          <div className="mt-10 rounded-lg border border-dashed border-white/10 p-12 text-center text-white/40">لا توجد نتائج مطابقة</div>
        )}
      </div>

      {open && <ProductModal product={open} onClose={() => setOpen(null)} onUpdated={onUpdated} />}
    </div>
  );
}
