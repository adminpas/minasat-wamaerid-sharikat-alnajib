"use client";

import { useEffect, useState } from "react";
import type { Product, ConditionKey, SpecField } from "@/db/schema";
import { CONDITION_LABEL, CONDITIONS } from "@/lib/catalog";
type Cat = {
  key: string;
  nameAr: string;
  icon: string;
  specSchema: SpecField[];
  subcategories: { key: string; nameAr: string; secondary: { key: string; nameAr: string }[] }[];
};

export type ProductFormValues = {
  sku: string; nameAr: string; nameEn: string; brand: string; category: string; subcategory: string; subcategoryAr: string;
  secondaryCategory: string; secondaryCategoryAr: string;
  condition: ConditionKey; origin: string; originAr: string; capacityKg: number; guaranteeMonths: number; price: number;
  oldPrice: number | null; imageUrl: string; videoUrl: string; description: string; features: string; dimensions: string;
  weightKg: number; power: string; isSpotlight: boolean;
  customAttributes: Record<string, string | number | boolean>;
};

export default function ProductForm({
  initial, onCancel, onSave, origins,
}: {
  initial: Product | null;
  onCancel: () => void;
  onSave: (v: ProductFormValues) => Promise<void>;
  origins: { key: string; nameAr: string }[];
}) {
  const [v, setV] = useState<ProductFormValues>({
    sku: initial?.sku ?? "",
    nameAr: initial?.nameAr ?? "",
    nameEn: initial?.nameEn ?? "",
    brand: initial?.brand ?? "",
    category: initial?.category ?? "washers",
    subcategory: initial?.subcategory ?? "computer",
    subcategoryAr: initial?.subcategoryAr ?? "غسالات كمبيوتر",
    secondaryCategory: initial?.secondaryCategory ?? "",
    secondaryCategoryAr: initial?.secondaryCategoryAr ?? "",
    condition: initial?.condition ?? "new",
    origin: initial?.origin ?? "italy",
    originAr: initial?.originAr ?? "إيطالي",
    capacityKg: initial?.capacityKg ?? 15,
    guaranteeMonths: initial?.guaranteeMonths ?? 12,
    price: initial?.price ?? 0,
    oldPrice: initial?.oldPrice ?? null,
    imageUrl: initial?.imageUrl ?? "",
    videoUrl: initial?.videoUrl ?? "",
    description: initial?.description ?? "",
    features: (initial?.features ?? []).join("\n"),
    dimensions: initial?.dimensions ?? "",
    weightKg: initial?.weightKg ?? 200,
    power: initial?.power ?? "380V ثلاثي الأطوار - 50Hz",
    isSpotlight: initial?.isSpotlight ?? false,
    customAttributes: initial?.customAttributes ?? {},
  });
  const [saving, setSaving] = useState(false);
  const [CATEGORIES, setCategories] = useState<Cat[]>([]);

  // live taxonomy so newly added sections appear here without any code change
  useEffect(() => {
    let alive = true;
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        const rows = (d.categories ?? []).filter((x: { isActive: boolean }) => x.isActive);
        setCategories(
          rows
            .filter((x: { level: number }) => x.level === 1)
            .map((m: { key: string; nameAr: string; icon: string; specSchema?: SpecField[] }) => ({
              ...m,
              specSchema: m.specSchema ?? [],
              subcategories: rows
                .filter((z: { level: number; parentKey: string }) => z.level === 2 && z.parentKey === m.key)
                .map((sub: { key: string; nameAr: string }) => ({
                  ...sub,
                  secondary: rows
                    .filter((sec: { level: number; parentKey: string }) => sec.level === 3 && sec.parentKey === sub.key)
                    .map((sec: { key: string; nameAr: string }) => ({ key: sec.key, nameAr: sec.nameAr })),
                })),
            })),
        );
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  const [uploading, setUploading] = useState<"image" | "video" | null>(null);

  /** Upload straight from the phone camera / gallery and attach to this product. */
  async function uploadTo(field: "imageUrl" | "videoUrl", files: FileList | null) {
    if (!files || !files.length) return;
    setUploading(field === "imageUrl" ? "image" : "video");
    const fd = new FormData();
    fd.append("file", files[0]);
    try {
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await r.json();
      if (r.ok && d.files?.[0]) set(field, d.files[0].url);
      else alert(d.error || "تعذر الرفع");
    } catch { alert("تعذر الرفع"); }
    setUploading(null);
  }
  const cat = CATEGORIES.find((c) => c.key === v.category) ?? CATEGORIES[0];
  const subs = cat?.subcategories ?? [];
  const currentSub = subs.find((s) => s.key === v.subcategory) ?? subs[0];
  const secondary = currentSub?.secondary ?? [];
  const dynamicFields = cat?.specSchema ?? [];
  const set = <K extends keyof ProductFormValues>(k: K, val: ProductFormValues[K]) => setV((s) => ({ ...s, [k]: val }));
  const setAttr = (key: string, value: string | number | boolean) =>
    setV((s) => ({ ...s, customAttributes: { ...s.customAttributes, [key]: value } }));

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm md:items-center md:p-6" onClick={onCancel}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => { e.preventDefault(); setSaving(true); await onSave(v); setSaving(false); }}
        className="panel panel-glow max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl p-6 md:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">{initial ? "تعديل المنتج والمواصفات" : "إضافة منتج جديد"}</h2>
          <button type="button" onClick={onCancel} className="text-2xl text-white/50 hover:text-white">✕</button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <L label="الاسم بالعربي"><input required className="input" value={v.nameAr} onChange={(e) => set("nameAr", e.target.value)} /></L>
          <L label="الاسم بالإنجليزي / الموديل"><input className="input" value={v.nameEn} onChange={(e) => set("nameEn", e.target.value)} /></L>
          <L label="الماركة"><input className="input" value={v.brand} onChange={(e) => set("brand", e.target.value)} /></L>
          <L label="SKU"><input className="input font-mono" value={v.sku} onChange={(e) => set("sku", e.target.value)} placeholder="تلقائي إذا تُرك فارغاً" /></L>
          <L label="القسم الرئيسي">
            <select className="input" value={v.category} onChange={(e) => { const c = CATEGORIES.find((x) => x.key === e.target.value); if (!c) return; const firstSub = c.subcategories[0]; const firstSec = firstSub?.secondary?.[0]; setV((s) => ({ ...s, category: c.key, subcategory: firstSub?.key ?? "", subcategoryAr: firstSub?.nameAr ?? "", secondaryCategory: firstSec?.key ?? "", secondaryCategoryAr: firstSec?.nameAr ?? "", customAttributes: {} })); }}>
              {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.icon} {c.nameAr}</option>)}
            </select>
          </L>
          <L label="القسم الفرعي (الاسم السوقي)">
            <select className="input" value={v.subcategory} onChange={(e) => { const sub = subs.find((x) => x.key === e.target.value); if (!sub) return; const firstSec = sub.secondary?.[0]; setV((st) => ({ ...st, subcategory: sub.key, subcategoryAr: sub.nameAr, secondaryCategory: firstSec?.key ?? "", secondaryCategoryAr: firstSec?.nameAr ?? "" })); }}>
              {subs.map((s) => <option key={s.key} value={s.key}>{s.nameAr}</option>)}
            </select>
          </L>
          {secondary.length > 0 && (
            <L label="القسم الثانوي">
              <select className="input" value={v.secondaryCategory} onChange={(e) => { const sec = secondary.find((x) => x.key === e.target.value); setV((st) => ({ ...st, secondaryCategory: sec?.key ?? "", secondaryCategoryAr: sec?.nameAr ?? "" })); }}>
                <option value="">— بدون —</option>
                {secondary.map((sec) => <option key={sec.key} value={sec.key}>{sec.nameAr}</option>)}
              </select>
            </L>
          )}
          <L label="الحالة">
            <select className="input" value={v.condition} onChange={(e) => set("condition", e.target.value as ConditionKey)}>
              {CONDITIONS.map((c) => <option key={c} value={c}>{CONDITION_LABEL[c]}</option>)}
            </select>
          </L>
          <L label="بلد الصنع">
            <select className="input" value={v.origin} onChange={(e) => { const o = origins.find((x) => x.key === e.target.value)!; setV((s) => ({ ...s, origin: o.key, originAr: o.nameAr })); }}>
              {origins.map((o) => <option key={o.key} value={o.key}>{o.nameAr}</option>)}
            </select>
          </L>
          <L label="السعة (كجم)"><input type="number" className="input" value={v.capacityKg} onChange={(e) => set("capacityKg", Number(e.target.value))} /></L>
          <L label="الضمان (شهر)"><input type="number" className="input" value={v.guaranteeMonths} onChange={(e) => set("guaranteeMonths", Number(e.target.value))} /></L>
          <L label="السعر الصافي (ر.س)"><input type="number" required className="input" value={v.price} onChange={(e) => set("price", Number(e.target.value))} /></L>
          <L label="السعر قبل الخصم (اختياري)"><input type="number" className="input" value={v.oldPrice ?? ""} onChange={(e) => set("oldPrice", e.target.value ? Number(e.target.value) : null)} /></L>
          <L label="الأبعاد (سم)"><input className="input" value={v.dimensions} onChange={(e) => set("dimensions", e.target.value)} placeholder="90 × 110 × 150 سم" /></L>
          <L label="الوزن (كجم)"><input type="number" className="input" value={v.weightKg} onChange={(e) => set("weightKg", Number(e.target.value))} /></L>
          <L label="متطلبات الكهرباء"><input className="input" value={v.power} onChange={(e) => set("power", e.target.value)} /></L>
          <L label="🎥 فيديو العرض">
            <div className="flex gap-1">
              <input required className="input font-mono text-[10px]" value={v.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} placeholder="مطلوب: ارفع فيديو تشغيل حقيقي أو الصق رابطاً" />
              <label className="flex cursor-pointer items-center rounded-lg bg-gold px-3 text-xs font-black text-bg">
                {uploading === "video" ? "..." : "رفع"}
                <input type="file" accept="video/*" capture="environment" hidden onChange={(e) => uploadTo("videoUrl", e.target.files)} />
              </label>
            </div>
          </L>
          <L label="🖼️ صورة المنتج">
            <div className="flex gap-1">
              <input required className="input font-mono text-[10px]" value={v.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="مطلوب: ارفع صورة حقيقية أو الصق رابطاً" />
              <label className="flex cursor-pointer items-center rounded-lg bg-gold px-3 text-xs font-black text-bg">
                {uploading === "image" ? "..." : "رفع"}
                <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => uploadTo("imageUrl", e.target.files)} />
              </label>
            </div>
          </L>
          <L label="Spotlight (بانر العرض الحصري)">
            <label className="flex h-[46px] items-center gap-2 rounded-xl border border-white/10 bg-bg px-3 text-sm">
              <input type="checkbox" checked={v.isSpotlight} onChange={(e) => set("isSpotlight", e.target.checked)} className="accent-[#c5a059]" /> عرض في البانر الرئيسي
            </label>
          </L>

          {dynamicFields.map((field) => (
            <L key={field.key} label={`⚙️ ${field.label}${field.unit ? ` (${field.unit})` : ""}`}>
              {field.type === "select" ? (
                <select required={field.required} className="input" value={String(v.customAttributes[field.key] ?? "")}
                  onChange={(e) => setAttr(field.key, e.target.value)}>
                  <option value="">— اختر —</option>
                  {(field.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              ) : field.type === "boolean" ? (
                <label className="flex h-[46px] items-center gap-2 rounded-xl border border-white/10 bg-bg px-3 text-sm">
                  <input type="checkbox" checked={!!v.customAttributes[field.key]} onChange={(e) => setAttr(field.key, e.target.checked)} className="accent-[#c5a059]" />
                  {v.customAttributes[field.key] ? "نعم" : "لا"}
                </label>
              ) : (
                <input required={field.required} type={field.type === "number" ? "number" : "text"} className="input"
                  value={String(v.customAttributes[field.key] ?? "")}
                  onChange={(e) => setAttr(field.key, field.type === "number" ? Number(e.target.value) : e.target.value)} />
              )}
            </L>
          ))}
        </div>
        {(v.imageUrl || v.videoUrl) && (
          <div className="mt-3 flex flex-wrap gap-2 rounded-lg bg-bg p-2">
            {v.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={v.imageUrl} alt="" className="h-24 w-20 rounded object-cover" />
            )}
            {v.videoUrl && <video src={v.videoUrl} className="h-24 w-36 rounded object-cover" controls muted />}
            <span className="self-center text-[10px] text-white/45">معاينة مباشرة</span>
          </div>
        )}
        {!initial && !v.imageUrl && (
          <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-200">
            ⚠️ ارفع صورة حقيقية وفيديو تشغيل فعلي للمعدة. لا ينشر النظام تلقائياً وسائط من قسم مختلف للمنتجات الجديدة.
          </div>
        )}
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <L label="الوصف"><textarea rows={4} className="input" value={v.description} onChange={(e) => set("description", e.target.value)} /></L>
          <L label="المميزات (سطر لكل ميزة)"><textarea rows={4} className="input" value={v.features} onChange={(e) => set("features", e.target.value)} /></L>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-ghost rounded-xl px-5 py-2.5 text-sm font-bold">إلغاء</button>
          <button disabled={saving} className="btn-gold rounded-xl px-6 py-2.5 text-sm disabled:opacity-60">{saving ? "جاري الحفظ..." : "حفظ المنتج"}</button>
        </div>
      </form>
    </div>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs">
      <span className="mb-1 block text-white/55">{label}</span>
      {children}
    </label>
  );
}
