import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col bg-[#f5f0eb] relative">
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(214,211,209,0.4),transparent)] pointer-events-none" aria-hidden />
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 max-w-[430px] w-full mx-auto">
        <h1 className="font-barlow-bold text-2xl font-bold text-stone-900 tracking-tight">Percetakan</h1>
        <p className="font-monterat-tipis text-stone-500 mt-1.5 text-sm">Pilih untuk masuk atau daftar akun</p>
        <div className="flex flex-col gap-3 w-full mt-8">
          <Link
            href="/login"
            className="font-barlow-bold w-full min-h-[52px] flex items-center justify-center rounded-2xl bg-stone-900 text-white font-semibold text-[15px] shadow-lg shadow-stone-900/20 hover:bg-stone-800 active:scale-[0.99] transition-all duration-200"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="font-barlow-bold w-full min-h-[52px] flex items-center justify-center rounded-2xl bg-white border border-stone-200 text-stone-700 font-semibold text-[15px] hover:bg-stone-50 active:scale-[0.99] transition-all duration-200 shadow-sm"
          >
            Daftar
          </Link>
          <Link
            href="/admin/login"
            className="font-monterat-tipis mt-4 text-center text-sm font-medium text-stone-500 hover:text-stone-700 transition-colors"
          >
            Masuk sebagai Admin
          </Link>
        </div>
      </div>
    </main>
  );
}
