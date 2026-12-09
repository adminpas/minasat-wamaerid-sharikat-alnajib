"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminLogin() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    setLoading(false);
    if (!res.ok) return setErr("كلمة المرور غير صحيحة");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <form onSubmit={submit} className="panel panel-glow rounded-3xl p-8 text-center">
        <div className="text-5xl">🎛️</div>
        <h1 className="mt-3 text-2xl font-black">غرفة تحكم المالك</h1>
        <p className="mt-1 text-sm text-white/55">لوحة إدارة المنتجات والحجوزات والصيانة والفنيين</p>
        <input type="password" className="input mt-5" placeholder="كلمة مرور المالك" value={pw} onChange={(e) => setPw(e.target.value)} />
        {err && <div className="mt-2 text-sm text-red-300">{err}</div>}
        <button disabled={loading} className="btn-gold mt-3 w-full rounded-xl py-3 disabled:opacity-60">{loading ? "..." : "دخول"}</button>
        <Link href="/admin/install" className="btn-ghost mt-2 block rounded-xl py-3 text-sm font-bold">📲 تثبيت لوحة المدير كتطبيق</Link>
        <p className="mt-3 text-[11px] text-white/35">كلمة المرور الافتراضية للتجربة: admin123 (يجب تغييرها قبل الإطلاق عبر ADMIN_PASSWORD)</p>
      </form>
    </div>
  );
}
