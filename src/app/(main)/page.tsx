import Image from "next/image";
import { HomeCtaSection } from "../HomeCtaSection";
import { getCategoriesList } from "@/api/jasa/categories";
import type { CategoryJasa } from "@/api/jasa/categories";

/** URL icon kategori: pastikan punya scheme (http/https) */
function normalizeIconUrl(url: string): string {
  if (!url || typeof url !== "string") return url;
  const t = url.trim();
  if (t.startsWith("http://") || t.startsWith("https://")) return t;
  const base = process.env.NEXT_PUBLIC_API_JASA_URL ?? "http://localhost:8081";
  if (t.startsWith("/")) return `${base}${t}`;
  if (t.startsWith("localhost")) return `http://${t}`;
  return `${base}/${t}`;
}

export default async function Home() {
  let categories: CategoryJasa[] = [];
  try {
    const res = await getCategoriesList();
    categories = (res.data ?? []).filter((c) => c.is_active);
  } catch {
    // Tetap tampil homepage tanpa kategori
  }

  return (
    <main className="flex-1 w-full max-w-[430px] mx-auto px-4 py-6 pb-24">
      {/* Hero */}
      <section className="rounded-2xl bg-white border border-stone-100 shadow-lg shadow-stone-200/30 overflow-hidden mb-6">
        <div className="pt-4 px-4 pb-4">
          <div className="relative w-full h-44 sm:h-52 rounded-2xl overflow-hidden bg-stone-200">
            <Image
              src="/photo/printing1.webp"
              alt=""
              fill
              className="object-cover object-center"
              sizes="(max-width: 430px) 100vw, 430px"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/40 via-transparent to-transparent pointer-events-none" />
          </div>
        </div>
        <div className="px-5 pb-6">
          <h1 className="font-barlow-bold text-2xl font-bold text-stone-900 tracking-tight">
            Nabila Fotocopy
          </h1>
          <p className="font-monterat-tipis text-sm text-stone-600 mt-1.5">
            Cetak brosur, undangan, kartu nama, dan berbagai kebutuhan percetakan dengan hasil terbaik.
          </p>
        </div>
      </section>

      {/* Kategori Layanan - data dari API */}
      <section className="mb-6">
        <h2 className="font-barlow-bold text-lg font-bold text-stone-900 mb-3">
          Kategori Layanan
        </h2>
        {categories.length === 0 ? (
          <p className="font-monterat-tipis text-sm text-stone-500 py-4">
            Belum ada kategori layanan.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="rounded-2xl bg-white border border-stone-100 shadow-sm shadow-stone-200/20 p-4 hover:border-stone-200 hover:shadow-stone-200/30 transition-all flex items-start gap-3"
              >
                <div className="w-12 h-12 flex-shrink-0 rounded-xl bg-stone-100 overflow-hidden flex items-center justify-center">
                  {cat.meta?.icon ? (
                    <img
                      src={normalizeIconUrl(cat.meta.icon)}
                      alt=""
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-stone-500 font-barlow-bold text-lg">
                      {cat.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-barlow-bold text-stone-900 font-semibold text-[15px]">
                    {cat.name}
                  </h3>
                  {cat.slug ? (
                    <p className="font-monterat-tipis text-[11px] text-stone-400 truncate">
                      /{cat.slug}
                    </p>
                  ) : null}
                  {cat.description ? (
                    <p className="font-monterat-tipis text-xs text-stone-500 mt-1 line-clamp-2">
                      {cat.description}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CTA: Daftar/Masuk (belum login) atau Lihat layanan (sudah login) */}
      <HomeCtaSection />
    </main>
  );
}
