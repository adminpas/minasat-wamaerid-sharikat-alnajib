"use client";

import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Platform = "android" | "ios" | "windows" | "mac" | "linux" | "other";

const HELP: Record<Platform, { icon: string; title: string; steps: string[] }> = {
  android: {
    icon: "🤖", title: "Android — Chrome / Samsung Internet / Edge",
    steps: ["افتح المنصة عبر رابط HTTPS الدائم", "اضغط «تثبيت الآن» إن ظهر، أو قائمة ⋮", "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»", "افتح أيقونة النجيب من الشاشة الرئيسية"],
  },
  ios: {
    icon: "🍎", title: "iPhone / iPad — Safari",
    steps: ["افتح الرابط في Safari (ليس متصفحاً داخل واتساب)", "اضغط زر المشاركة ⬆️", "مرّر واختر «إضافة إلى الشاشة الرئيسية»", "أكد الاسم واضغط «إضافة»"],
  },
  windows: {
    icon: "🪟", title: "Windows — Edge / Chrome",
    steps: ["افتح المنصة في Edge أو Chrome", "اضغط أيقونة التثبيت في شريط العنوان", "اختر «تثبيت»", "سيظهر في قائمة Start وسطح المكتب"],
  },
  mac: {
    icon: "💻", title: "macOS — Safari / Chrome / Edge",
    steps: ["Safari: File ← Add to Dock", "أو Chrome: اضغط أيقونة التثبيت في شريط العنوان", "وافق على التثبيت", "شغّله من Dock أو Applications"],
  },
  linux: {
    icon: "🐧", title: "Linux / ChromeOS — Chrome / Edge",
    steps: ["افتح المنصة في Chrome أو Edge", "اضغط أيقونة التثبيت", "وافق على إضافة التطبيق", "شغّله من قائمة التطبيقات"],
  },
  other: {
    icon: "🌐", title: "متصفح ويب",
    steps: ["استخدم رابط HTTPS دائم", "ابحث عن «تثبيت التطبيق» في قائمة المتصفح", "إن لم يدعم التثبيت، استخدم المنصة مباشرة كويب", "كل الوظائف تعمل من المتصفح"],
  },
};

function detect(): Platform {
  const ua = navigator.userAgent.toLowerCase();
  const platform = (navigator.platform || "").toLowerCase();
  if (/android/.test(ua)) return "android";
  if (/iphone|ipad|ipod/.test(ua) || (platform.includes("mac") && navigator.maxTouchPoints > 1)) return "ios";
  if (/windows/.test(ua)) return "windows";
  if (/macintosh|mac os/.test(ua)) return "mac";
  if (/linux|cros/.test(ua)) return "linux";
  return "other";
}

export default function InstallClient() {
  const [platform, setPlatform] = useState<Platform>("other");
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [checks, setChecks] = useState({ https: false, sw: false, manifest: false, standalone: false, online: true });

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const initialTimer = setTimeout(() => {
      setPlatform(detect());
      setInstalled(standalone);
      setChecks((c) => ({ ...c, https: location.protocol === "https:" || location.hostname === "localhost", standalone, online: navigator.onLine }));
    }, 0);

    let alive = true;
    Promise.all([
      fetch("/manifest.webmanifest", { cache: "no-store" }).then((r) => r.ok).catch(() => false),
      navigator.serviceWorker?.getRegistration().then((r) => !!r).catch(() => false) ?? Promise.resolve(false),
    ]).then(([manifest, sw]) => { if (alive) setChecks((c) => ({ ...c, manifest, sw })); });

    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPromptEvent); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", () => setInstalled(true));
    return () => {
      alive = false;
      clearTimeout(initialTimer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const result = await prompt.userChoice;
    if (result.outcome === "accepted") setInstalled(true);
    setPrompt(null);
  }

  const help = HELP[platform];
  const requirementsOk = checks.https && checks.manifest && checks.sw;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8">
      <div className="panel panel-glow rounded-2xl p-6 text-center">
        <p className="text-xs font-black tracking-[0.3em] text-gold2">UNIVERSAL INSTALL</p>
        <h1 className="mt-1 text-2xl font-black md:text-3xl">📲 تثبيت المنصة كتطبيق</h1>
        <p className="mt-1 text-sm text-white/60">تعمل كتطبيق ومنصة ويب من نفس النظام على الجوال والكمبيوتر واللوحي.</p>

        <div className="mx-auto mt-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-gold to-gold2 text-3xl shadow-xl shadow-gold/25">🧺</div>
        <div className="mt-2 text-sm font-black">منصة شركة النجيب المتطورة لمعدات المغاسل</div>

        {installed ? (
          <div className="mt-4 rounded-xl bg-price/15 p-3 text-sm font-black text-price">✅ التطبيق مثبّت ويعمل بوضع مستقل</div>
        ) : prompt ? (
          <button onClick={install} className="btn-gold mt-4 w-full rounded-xl py-3.5 text-base">📲 تثبيت الآن على هذا الجهاز</button>
        ) : (
          <div className="mt-4 rounded-xl bg-white/5 p-3 text-xs text-white/60">
            اتبع تعليمات جهازك أدناه. بعض الأنظمة لا تعرض زر التثبيت تلقائياً.
          </div>
        )}
      </div>

      <div className="panel mt-4 rounded-2xl p-5">
        <h2 className="font-black text-gold2">{help.icon} جهازك: {help.title}</h2>
        <ol className="mt-3 space-y-2">
          {help.steps.map((step, i) => (
            <li key={step} className="flex gap-2.5 rounded-xl bg-bg p-3 text-sm text-white/80">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-black text-bg">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="panel mt-4 rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-black text-gold2">🩺 فحص قابلية التثبيت</h2>
          <span className={`rounded px-2 py-1 text-[11px] font-black ${requirementsOk ? "bg-price/20 text-price" : "bg-amber-500/20 text-amber-300"}`}>
            {requirementsOk ? "جاهز للتثبيت" : "يحتاج إعداد"}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            ["HTTPS", checks.https], ["Manifest", checks.manifest], ["Service Worker", checks.sw],
            ["متصل", checks.online], ["مُثبّت", checks.standalone],
          ].map(([label, ok]) => (
            <div key={String(label)} className="rounded-xl bg-bg p-2.5 text-center text-[11px]">
              <div className="text-lg">{ok ? "✅" : "⚠️"}</div>
              <div className="text-white/60">{label}</div>
            </div>
          ))}
        </div>
        {!checks.https && <p className="mt-2 text-[11px] text-amber-300">التثبيت يحتاج رابط HTTPS دائم؛ رابط localhost أو ملف HTML غير كافٍ.</p>}
      </div>

      <div className="panel mt-4 rounded-2xl p-4 text-[11px] leading-relaxed text-white/55">
        <b className="text-gold2">الأنظمة المدعومة:</b> Android · iOS/iPadOS · Windows · macOS · Linux · ChromeOS · متصفحات الويب الحديثة.
        التثبيت هو PWA موحّد؛ النشر في App Store وGoogle Play كحزمة أصلية يحتاج تغليفاً وتوقيعاً منفصلاً لاحقاً.
      </div>
    </div>
  );
}
