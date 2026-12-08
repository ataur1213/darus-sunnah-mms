'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, Lock, Phone, UserRound } from 'lucide-react';
import { normalizeBangladeshPhone } from '@/lib/auth-client';

export default function SetupAdminPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [setupKey, setSetupKey] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const phoneNumber = normalizeBangladeshPhone(phone);
    if (!phoneNumber || name.trim().length < 2 || password.length < 8 || password !== confirmPassword || setupKey.length < 32) {
      setError('নাম, সঠিক মোবাইল, একই ৮+ অক্ষরের পাসওয়ার্ড এবং Vercel-এর ৩২+ অক্ষরের setup key দিন।');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/api/setup-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-initial-admin-key': setupKey },
        body: JSON.stringify({ name: name.trim(), phoneNumber, password }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? 'Admin account তৈরি করা যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।');
        return;
      }
      router.replace('/login?admin-created=1');
    } catch {
      setError('সার্ভারে সংযোগ হয়নি। Deployment এবং database চালু আছে কি না দেখুন।');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-65px)] max-w-lg items-center px-4 py-10">
      <section className="w-full rounded-2xl border border-[#DCE4DD] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F6E52] text-white"><KeyRound className="h-6 w-6" /></div>
        <h1 className="text-xl font-bold text-[#16211D]">প্রথম Admin account তৈরি করুন</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#55665F]">এটি একবারই ব্যবহার করা যাবে। Vercel-এ রাখা INITIAL_ADMIN_SETUP_KEY এখানে দিন। কোনো SMS বা OTP লাগবে না।</p>
        {error ? <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold text-[#16211D]">Admin-এর নাম
            <span className="relative mt-1 block"><UserRound className="absolute top-3 left-3 h-4 w-4 text-[#64756E]" /><input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-[#D4DDD5] py-2.5 pr-3 pl-10 font-normal" /></span>
          </label>
          <label className="block text-sm font-semibold text-[#16211D]">মোবাইল নম্বর
            <span className="relative mt-1 block"><Phone className="absolute top-3 left-3 h-4 w-4 text-[#64756E]" /><input required autoComplete="tel" inputMode="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(event) => setPhone(event.target.value)} className="w-full rounded-xl border border-[#D4DDD5] py-2.5 pr-3 pl-10 font-normal" /></span>
          </label>
          <label className="block text-sm font-semibold text-[#16211D]">পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
            <span className="relative mt-1 block"><Lock className="absolute top-3 left-3 h-4 w-4 text-[#64756E]" /><input required type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-[#D4DDD5] py-2.5 pr-3 pl-10 font-normal" /></span>
          </label>
          <label className="block text-sm font-semibold text-[#16211D]">পাসওয়ার্ড আবার লিখুন
            <input required type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DDD5] px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold text-[#16211D]">একবারের setup key
            <input required type="password" autoComplete="off" value={setupKey} onChange={(event) => setSetupKey(event.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DDD5] px-3 py-2.5 font-normal" />
          </label>
          <button disabled={busy} className="w-full rounded-xl bg-[#0F6E52] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? 'তৈরি হচ্ছে…' : 'Admin account তৈরি করুন'}</button>
        </form>
        <Link href="/login" className="mt-4 inline-block text-sm font-semibold text-[#0F6E52] hover:underline">লগইন পেইজে ফিরে যান</Link>
      </section>
    </main>
  );
}
