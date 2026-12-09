"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Step = { id: string; title: string; body: string; href?: string; cta?: string };

const SECTIONS: { key: string; title: string; icon: string; steps: Step[] }[] = [
  {
    key: "install", title: "تثبيت التطبيق على جوالك", icon: "📲",
    steps: [
      { id: "i1", title: "افتح الرابط في متصفح جوالك", body: "استخدم Chrome على أندرويد أو Safari على آيفون. تأكد أنك تستخدم أحدث رابط معاينة." },
      { id: "i2", title: "أندرويد: قائمة ⋮ ← «تثبيت التطبيق»", body: "قد تظهر باسم «إضافة إلى الشاشة الرئيسية». ستجد أيقونة النجيب المتطورة على شاشتك." },
      { id: "i3", title: "آيفون: زر المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية»", body: "سيفتح بملء الشاشة بدون شريط المتصفح تماماً كتطبيق أصلي." },
      { id: "i4", title: "افتح التطبيق من الأيقونة وتأكد من ظهور الأقسام", body: "يجب أن ترى الشعار المتحرك والصالات والبوسترات والأسعار." },
    ],
  },
  {
    key: "admin", title: "لوحة مدير النظام — رفع وإدخال", icon: "🎛️",
    steps: [
      { id: "a1", title: "ادخل لوحة المالك", body: "كلمة المرور الافتراضية admin123 — غيّرها قبل الإطلاق من متغير البيئة ADMIN_PASSWORD.", href: "/admin", cta: "فتح اللوحة" },
      { id: "a2", title: "أضف قسماً جديداً", body: "تبويب «إدارة الأقسام» ← اختر المستوى (رئيسي/فرعي) ← الاسم والأيقونة ووحدة القياس ← يظهر فوراً في الواجهة." },
      { id: "a3", title: "أضف خدمة جديدة", body: "تبويب «الخدمات والهوية» ← اسم الخدمة وأيقونتها ولونها ← تظهر في شريط الخدمات المتحرك." },
      { id: "a4", title: "ارفع صورة وفيديو من كاميرا جوالك", body: "تبويب «المنتجات» ← ＋ إضافة منتج ← اضغط «رفع» بجانب الصورة أو الفيديو ← التقط أو اختر من المعرض، وستظهر معاينة مباشرة." },
      { id: "a5", title: "اكتب البيانات والسعر", body: "الاسم، الماركة، القسم، الحالة (جديد/مجدد)، السعة، الضمان، والسعر بالريال. الحقول الناقصة تُكمل تلقائياً بقيم منطقية." },
      { id: "a6", title: "تحقق من ظهور المنتج للعملاء", body: "افتح الصفحة الرئيسية أو صفحة القسم وتأكد أن البوستر والسعر والفيديو تظهر بشكل صحيح.", href: "/", cta: "عرض الواجهة" },
      { id: "a7", title: "اضبط حساب التحصيل", body: "تبويب «حساب التحصيل» ← اسم المستفيد والبنك والآيبان ← فعّل مدى/Apple Pay/التحويل ← اعتمد الحساب." },
      { id: "a8", title: "أضف إعلاناً وخبراً", body: "تبويبا «الإعلانات» و«شريط الأخبار» لعرض عروضك وتنبيهاتك للعملاء." },
    ],
  },
  {
    key: "customer", title: "تجربة العميل — تصفح وحجز ودفع", icon: "👤",
    steps: [
      { id: "c1", title: "تصفح الأقسام والعروض", body: "افتح الرئيسية وتنقّل بين «قسم المعدات الجديدة» و«المستعملة والمجددة»، وجرّب الصالات والفلاتر والبحث.", href: "/", cta: "ابدأ التصفح" },
      { id: "c2", title: "افتح أي معدة وشاهد العرض", body: "اضغط أي بوستر لتفتح النافذة السينمائية: فيديو التشغيل، الأبعاد، الوزن، الكهرباء، المميزات." },
      { id: "c3", title: "أنشئ حساب عميل مع الموقع", body: "عند الضغط على شراء أو حجز ستُنقل لصفحة الحساب. أدخل بياناتك واضغط «تحديد موقعي» لحساب الشحن والتركيب.", href: "/account", cta: "إنشاء حساب" },
      { id: "c4", title: "جرّب الحجز المؤقت 24 ساعة بعربون", body: "من السلة اختر نسبة العربون (5% / 10% / 20%) وأكّد الحجز — ستظهر الماكينة «محجوزة» لبقية العملاء." },
      { id: "c5", title: "نفّذ شراءً مباشراً", body: "من السلة راجع الإجمالي (السعر + الشحن + التركيب + ضريبة 15%) واختر مدى أو Apple Pay أو تحويل بنكي.", href: "/cart", cta: "فتح السلة" },
      { id: "c6", title: "حمّل الفاتورة وتابع الطلب", body: "بعد الدفع تصدر فاتورة ضريبية قابلة للتحميل PDF، وتتابع حالتها من «طلباتي».", href: "/dashboard", cta: "طلباتي" },
      { id: "c7", title: "اطلب صيانة", body: "من مركز الصيانة اختر «ميدانية» أو «شحن للورشة» وتابع مسار الفني على الخريطة.", href: "/maintenance", cta: "مركز الصيانة" },
    ],
  },
  {
    key: "launch", title: "قبل الإطلاق الرسمي", icon: "🚀",
    steps: [
      { id: "l1", title: "شغّل الفحص الشامل", body: "تأكد أن النتيجة 100% قبل أي إطلاق.", href: "/system", cta: "الفحص الشامل" },
      { id: "l2", title: "غيّر كلمة مرور المالك", body: "عبر متغير البيئة ADMIN_PASSWORD — لا تتركها admin123." },
      { id: "l3", title: "أدخل بيانات الحساب البنكي الحقيقي", body: "الآيبان والرقم الضريبي والسجل التجاري الفعلي لشركتك." },
      { id: "l4", title: "استبدل الصور والفيديوهات بمعداتك الحقيقية", body: "صوّر معداتك في مستودع جدة وارفعها — أفضل بكثير من الصور التوضيحية." },
      { id: "l5", title: "اربط بوابة دفع فعلية", body: "Moyasar أو HyperPay لتحصيل حقيقي إلى حساب الشركة (يحتاج تفعيل تجاري من البنك)." },
      { id: "l6", title: "انشر على استضافة دائمة", body: "Vercel للتطبيق + Neon/Supabase لقاعدة البيانات، لتحصل على رابط ثابت لا يتغيّر ويعمل من أي جهاز." },
    ],
  },
];

export default function GuideClient() {
  const [done, setDone] = useState<string[]>([]);
  const [open, setOpen] = useState<string>("install");

  useEffect(() => {
    const id = setTimeout(() => setDone(JSON.parse(localStorage.getItem("lx_guide") || "[]")), 0);
    return () => clearTimeout(id);
  }, []);

  function toggle(id: string) {
    setDone((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem("lx_guide", JSON.stringify(next));
      return next;
    });
  }

  const total = SECTIONS.reduce((n, s) => n + s.steps.length, 0);
  const pct = Math.round((done.length / total) * 100);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8">
      <div className="panel panel-glow rounded-2xl p-5 md:p-6">
        <p className="text-xs font-black tracking-[0.3em] text-gold2">TEST & INSTALL GUIDE</p>
        <h1 className="mt-1 text-2xl font-black md:text-3xl">📋 دليل التجربة والتثبيت</h1>
        <p className="mt-1 text-sm text-white/60">اتبع الخطوات بالترتيب للتأكد من كل وظيفة قبل إطلاق المنصة والتطبيق.</p>
        <div className="mt-4">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-white/60">تقدّمك</span>
            <span className="text-gold2">{done.length}/{total} ({pct}%)</span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/8">
            <div className="h-full rounded-full bg-gradient-to-l from-gold to-gold2 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/admin" className="btn-gold rounded-xl px-4 py-2.5 text-sm">🎛️ لوحة المالك</Link>
          <Link href="/system" className="btn-ghost rounded-xl px-4 py-2.5 text-sm font-bold">🧪 الفحص الشامل</Link>
          <Link href="/" className="btn-ghost rounded-xl px-4 py-2.5 text-sm font-bold">🎬 الواجهة</Link>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {SECTIONS.map((sec) => {
          const secDone = sec.steps.filter((s) => done.includes(s.id)).length;
          const isOpen = open === sec.key;
          return (
            <div key={sec.key} className="panel overflow-hidden rounded-2xl">
              <button onClick={() => setOpen(isOpen ? "" : sec.key)} className="flex w-full items-center justify-between gap-2 p-4 text-right">
                <span className="flex items-center gap-2">
                  <span className="text-xl">{sec.icon}</span>
                  <span className="font-black">{sec.title}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-black ${secDone === sec.steps.length ? "bg-price/20 text-price" : "bg-white/8 text-white/50"}`}>
                    {secDone}/{sec.steps.length}
                  </span>
                  <span className="text-white/40">{isOpen ? "▲" : "▼"}</span>
                </span>
              </button>

              {isOpen && (
                <div className="space-y-2 border-t border-white/8 p-3">
                  {sec.steps.map((st, i) => {
                    const ok = done.includes(st.id);
                    return (
                      <div key={st.id} className={`rounded-xl p-3 transition ${ok ? "bg-price/8 ring-1 ring-price/25" : "bg-bg"}`}>
                        <label className="flex cursor-pointer items-start gap-3">
                          <input type="checkbox" checked={ok} onChange={() => toggle(st.id)} className="mt-1 h-4 w-4 shrink-0 accent-[#10b981]" />
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm font-black ${ok ? "text-price line-through" : ""}`}>
                              {i + 1}. {st.title}
                            </span>
                            <span className="mt-1 block text-xs leading-relaxed text-white/60">{st.body}</span>
                            {st.href && (
                              <Link href={st.href} className="btn-ghost mt-2 inline-block rounded-lg px-3 py-1.5 text-[11px] font-bold">
                                {st.cta} →
                              </Link>
                            )}
                          </span>
                        </label>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="panel mt-4 rounded-2xl p-4 text-xs leading-relaxed text-white/60">
        <h3 className="font-black text-gold2">💡 ملاحظة مهمة</h3>
        <p className="mt-1">
          التطبيق يحتاج <b>اتصالاً بالخادم</b> لعرض المنتجات وحفظ الطلبات ورفع الملفات، لأن بياناته في قاعدة بيانات حقيقية وليست داخل الصفحة.
          عند النشر على استضافة دائمة سيعمل من أي جهاز وفي أي مكان بشكل مستمر.
        </p>
      </div>
    </div>
  );
}
