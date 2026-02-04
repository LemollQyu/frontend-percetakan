"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { getToken } from "@/lib/auth";
import { getCategoriesList } from "@/api/jasa/categories";
import {
  getServicesList,
  createService,
  updateServiceStatus,
  deleteService,
  type ServiceJasa,
  type CreateServiceForm,
  type ServiceMedia,
} from "@/api/jasa/services";
import ConfirmDeleteServiceModal from "./ConfirmDeleteServiceModal";

function normalizeMediaUrl(url: string): string {
  if (!url || typeof url !== "string") return url;
  const t = url.trim();
  if (t.startsWith("http://") || t.startsWith("https://")) return t;
  const base = process.env.NEXT_PUBLIC_API_JASA_URL ?? "http://localhost:8081";
  // Backend bisa return "localhost:8081/path" tanpa scheme → tambah http:// saja, jangan base
  if (t.startsWith("localhost")) return "http://" + t;
  return t.startsWith("/") ? `${base}${t}` : `${base}/${t}`;
}

export default function AdminServicesPage() {
  const [list, setList] = useState<ServiceJasa[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Omit<CreateServiceForm, "base_price"> & { base_price: string }>({
    category_id: 0,
    name: "",
    description: "",
    base_price: "",
  });
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [thumbnailSlots, setThumbnailSlots] = useState<(File | null)[]>([null]);
  const [gallerySlots, setGallerySlots] = useState<(File | null)[]>([null]);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actioningId, setActioningId] = useState<number | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ id: number; name: string } | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [servicesRes, categoriesRes] = await Promise.all([
        getServicesList(),
        getCategoriesList(),
      ]);
      setList(servicesRes.data ?? []);
      setCategories(
        (categoriesRes.data ?? []).map((c) => ({ id: c.id, name: c.name }))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  // Satu thumbnail acak per service untuk tampilan list
  const displayThumbs = useMemo(() => {
    const thumbMap: Record<number, ServiceMedia[]> = {};
    list.forEach((svc) => {
      const mediaList = svc.media ?? (svc as { Media?: ServiceMedia[] }).Media ?? [];
      const thumbs = mediaList.filter(
        (m) => String((m as { type?: string; Type?: string }).type ?? (m as { type?: string; Type?: string }).Type ?? "").toLowerCase() === "thumbnail"
      );
      if (thumbs.length === 0) {
        thumbMap[svc.id] = [];
      } else {
        const shuffled = [...thumbs].sort(() => Math.random() - 0.5);
        thumbMap[svc.id] = shuffled.slice(0, 1);
      }
    });
    return thumbMap;
  }, [list]);

  const token = typeof window !== "undefined" ? getToken() : null;

  const handleFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: name === "category_id" ? Number(value) : value };
      return next;
    });
    setFormError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const thumbnailFiles = thumbnailSlots.filter((f): f is File => f != null && f.size > 0);
    const galleryFiles = gallerySlots.filter((f): f is File => f != null && f.size > 0);
    if (thumbnailFiles.length === 0) {
      setFormError("Minimal satu thumbnail wajib diisi.");
      return;
    }
    if (galleryFiles.length === 0) {
      setFormError("Minimal satu file gallery wajib diisi.");
      return;
    }
    setFormError("");
    setSubmitting(true);
    try {
      await createService(
        {
          category_id: form.category_id,
          name: form.name,
          description: form.description,
          base_price: form.base_price === "" ? undefined : Number(form.base_price),
        },
        {
          icon: iconFile ?? undefined,
          thumbnail: thumbnailFiles,
          gallery: galleryFiles,
        },
        token
      );
      setForm({
        category_id: categories[0]?.id ?? 0,
        name: "",
        description: "",
        base_price: "",
      });
      setIconFile(null);
      setThumbnailSlots([null]);
      setGallerySlots([null]);
      setShowForm(false);
      await fetchList();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Gagal membuat service.");
    } finally {
      setSubmitting(false);
    }
  };

  const setThumbnailAt = (index: number, file: File | null) => {
    setThumbnailSlots((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
  };

  const setGalleryAt = (index: number, file: File | null) => {
    setGallerySlots((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
  };

  const addThumbnailSlot = () => {
    if (thumbnailSlots.length >= 3) return;
    setThumbnailSlots((prev) => [...prev, null]);
  };

  const addGallerySlot = () => {
    setGallerySlots((prev) => [...prev, null]);
  };

  const handleToggleStatus = async (serviceId: number) => {
    if (!token) return;
    setActioningId(serviceId);
    try {
      await updateServiceStatus(serviceId, token);
      await fetchList();
    } catch {
      // could set toast/error
    } finally {
      setActioningId(null);
    }
  };

  const handleDeleteClick = (serviceId: number, serviceName: string) => {
    setDeleteModal({ id: serviceId, name: serviceName });
  };

  const handleDeleteConfirm = async () => {
    if (!token || !deleteModal) return;
    setActioningId(deleteModal.id);
    try {
      await deleteService(deleteModal.id, token);
      setDeleteModal(null);
      await fetchList();
    } catch {
      // could set toast/error
    } finally {
      setActioningId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f0eb]">
      <ConfirmDeleteServiceModal
        open={!!deleteModal}
        serviceName={deleteModal?.name ?? ""}
        onClose={() => setDeleteModal(null)}
        onConfirm={handleDeleteConfirm}
        loading={actioningId === deleteModal?.id}
      />
      <div
        className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(214,211,209,0.4),transparent)] pointer-events-none"
        aria-hidden
      />

      <main className="flex-1 w-full max-w-[900px] mx-auto px-4 py-6">
        <div className="flex items-center gap-4 mb-6">
          <Link
            href="/admin/dashboard"
            className="font-monterat-tipis text-sm font-semibold text-stone-600 hover:text-stone-900"
          >
            ← Dashboard
          </Link>
        </div>

        <div className="flex flex-col gap-6">
          {/* Form tambah service */}
          {showForm && (
            <div className="rounded-2xl bg-white border border-stone-100 shadow-lg shadow-stone-200/30 overflow-hidden">
              <div className="px-5 pt-5 pb-4">
                <h2 className="font-barlow-bold text-lg font-bold text-stone-900 mb-4">
                  Service Baru
                </h2>
                {formError && (
                  <div
                    role="alert"
                    className="font-monterat-tipis mb-4 flex items-start gap-3 rounded-2xl bg-red-50/90 border border-red-100 px-4 py-3 text-sm font-medium text-red-800"
                  >
                    <span className="flex-shrink-0 mt-0.5 text-red-500" aria-hidden>●</span>
                    <span>{formError}</span>
                  </div>
                )}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="svc-category"
                      className="font-monterat-tipis block text-[13px] font-semibold text-stone-600 mb-1.5"
                    >
                      Kategori
                    </label>
                    <select
                      id="svc-category"
                      name="category_id"
                      value={form.category_id || ""}
                      onChange={handleFormChange}
                      required
                      className="font-monterat-tipis w-full min-h-[46px] rounded-xl border border-stone-200 bg-stone-50/80 px-4 text-[15px] font-medium text-stone-900 focus:bg-white focus:border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-200/80"
                    >
                      <option value="">Pilih kategori</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="svc-name"
                      className="font-monterat-tipis block text-[13px] font-semibold text-stone-600 mb-1.5"
                    >
                      Nama Service
                    </label>
                    <input
                      id="svc-name"
                      type="text"
                      name="name"
                      value={form.name}
                      onChange={handleFormChange}
                      required
                      maxLength={200}
                      placeholder="Contoh: Cetak Brosur A4"
                      className="font-monterat-tipis w-full min-h-[46px] rounded-xl border border-stone-200 bg-stone-50/80 px-4 text-[15px] font-medium text-stone-900 placeholder-stone-400 focus:bg-white focus:border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-200/80"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="svc-desc"
                      className="font-monterat-tipis block text-[13px] font-semibold text-stone-600 mb-1.5"
                    >
                      Deskripsi
                    </label>
                    <textarea
                      id="svc-desc"
                      name="description"
                      value={form.description}
                      onChange={handleFormChange}
                      required
                      rows={3}
                      placeholder="Deskripsi layanan"
                      className="font-monterat-tipis w-full rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-3 text-[15px] font-medium text-stone-900 placeholder-stone-400 focus:bg-white focus:border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-200/80 resize-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="svc-price"
                      className="font-monterat-tipis block text-[13px] font-semibold text-stone-600 mb-1.5"
                    >
                      Harga Dasar (opsional)
                    </label>
                    <input
                      id="svc-price"
                      type="number"
                      name="base_price"
                      min={0}
                      step={0.01}
                      value={form.base_price}
                      onChange={handleFormChange}
                      placeholder="0"
                      className="font-monterat-tipis w-full min-h-[46px] rounded-xl border border-stone-200 bg-stone-50/80 px-4 text-[15px] font-medium text-stone-900 placeholder-stone-400 focus:bg-white focus:border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-200/80"
                    />
                  </div>
                  <div className="space-y-6">
                    <span className="font-monterat-tipis block text-[13px] font-semibold text-stone-600 mb-1.5">
                      Media
                    </span>

                    {/* Icon (opsional) */}
                    <div>
                      <p className="font-monterat-tipis text-[13px] text-stone-700 mb-2">
                        Icon (opsional)
                      </p>
                      <label className="inline-flex items-center gap-2 font-monterat-tipis text-sm text-stone-600 cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          className="text-sm file:mr-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-stone-200 file:font-semibold file:text-stone-700 hover:file:bg-stone-300"
                          onChange={(e) => setIconFile(e.target.files?.[0] ?? null)}
                        />
                      </label>
                    </div>

                    {/* Thumbnail: wadah kotak, maks 3 */}
                    <div>
                      <p className="font-monterat-tipis text-[13px] font-semibold text-stone-600 mb-1.5">
                        Thumbnail (wajib, maks 3)
                      </p>
                      <p className="font-monterat-tipis text-[12px] text-stone-700 mb-3">
                        Klik kotak untuk upload. Tambah kotak dengan tombol + Thumbnail.
                      </p>
                      <div className="flex flex-wrap gap-4">
                        {thumbnailSlots.map((file, i) => (
                          <div
                            key={i}
                            className="w-28 h-28 flex-shrink-0 rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/80 overflow-hidden flex flex-col items-center justify-center"
                          >
                            {file ? (
                              <div className="relative w-full h-full group">
                                <img
                                  src={URL.createObjectURL(file)}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => setThumbnailAt(i, null)}
                                  className="absolute inset-0 flex items-center justify-center bg-stone-900/60 opacity-0 group-hover:opacity-100 transition-opacity font-monterat-tipis text-xs font-semibold text-white rounded-2xl"
                                >
                                  Hapus
                                </button>
                              </div>
                            ) : (
                              <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-2">
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="sr-only"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) setThumbnailAt(i, f);
                                    e.target.value = "";
                                  }}
                                />
                                <svg className="w-7 h-7 text-stone-300 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" />
                                </svg>
                                <span className="font-monterat-tipis text-[11px] text-stone-600 text-center">Upload</span>
                              </label>
                            )}
                          </div>
                        ))}
                        {thumbnailSlots.length < 3 && (
                          <button
                            type="button"
                            onClick={addThumbnailSlot}
                            className="w-28 h-28 flex-shrink-0 rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/50 hover:bg-stone-100/80 hover:border-stone-300 transition-colors flex flex-col items-center justify-center gap-1 text-stone-700 hover:text-stone-900"
                          >
                            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            <span className="font-monterat-tipis text-xs font-semibold">+ Thumbnail</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Gallery: wadah kotak */}
                    <div>
                      <p className="font-monterat-tipis text-[13px] font-semibold text-stone-600 mb-1.5">
                        Gallery (wajib)
                      </p>
                      <p className="font-monterat-tipis text-[12px] text-stone-700 mb-3">
                        Klik kotak untuk upload. Tambah kotak dengan tombol + Gallery.
                      </p>
                      <div className="flex flex-wrap gap-4">
                        {gallerySlots.map((file, i) => (
                          <div
                            key={i}
                            className="w-28 h-28 flex-shrink-0 rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/80 overflow-hidden flex flex-col items-center justify-center"
                          >
                            {file ? (
                              <div className="relative w-full h-full group">
                                <img
                                  src={URL.createObjectURL(file)}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => setGalleryAt(i, null)}
                                  className="absolute inset-0 flex items-center justify-center bg-stone-900/60 opacity-0 group-hover:opacity-100 transition-opacity font-monterat-tipis text-xs font-semibold text-white rounded-2xl"
                                >
                                  Hapus
                                </button>
                              </div>
                            ) : (
                              <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-2">
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="sr-only"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) setGalleryAt(i, f);
                                    e.target.value = "";
                                  }}
                                />
                                <svg className="w-7 h-7 text-stone-300 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" />
                                </svg>
                                <span className="font-monterat-tipis text-[11px] text-stone-600 text-center">Upload</span>
                              </label>
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={addGallerySlot}
                          className="w-28 h-28 flex-shrink-0 rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/50 hover:bg-stone-100/80 hover:border-stone-300 transition-colors flex flex-col items-center justify-center gap-1 text-stone-700 hover:text-stone-900"
                        >
                          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                          <span className="font-monterat-tipis text-xs font-semibold">+ Gallery</span>
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="font-barlow-bold min-h-[44px] px-5 rounded-2xl bg-stone-900 text-white font-semibold text-[15px] shadow-lg shadow-stone-900/20 hover:bg-stone-800 disabled:opacity-60 transition-all"
                    >
                      {submitting ? "Menyimpan..." : "Simpan"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setFormError("");
                      }}
                      className="font-monterat-tipis min-h-[44px] px-5 rounded-2xl border-2 border-stone-200 text-stone-600 font-semibold text-[15px] hover:bg-stone-50 transition-all"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Daftar service */}
          <div className="rounded-2xl bg-white border border-stone-100 shadow-lg shadow-stone-200/30 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-stone-100">
              <h2 className="font-barlow-bold text-base sm:text-lg font-bold text-stone-900">
                Daftar Service
              </h2>
              <p className="font-monterat-tipis text-[15px] sm:text-sm text-stone-700 mt-0.5 leading-relaxed">
                Kelola layanan: spesifikasi, media, dan nilai opsi di halaman detail
              </p>
              {!showForm && (
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="font-barlow-bold mt-4 flex items-center justify-center gap-2 rounded-2xl bg-stone-900 text-white font-semibold text-[15px] px-6 py-3 shadow-lg shadow-stone-900/20 hover:bg-stone-800 active:scale-[0.99] transition-all w-full sm:w-auto"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Tambah Service
                </button>
              )}
            </div>
            <div className="p-4">
              {loading && (
                <div className="flex justify-center py-12">
                  <span className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-stone-600" />
                </div>
              )}
              {!loading && error && (
                <div className="font-monterat-tipis rounded-2xl bg-red-50/90 border border-red-100 px-4 py-3 text-sm text-red-800">
                  {error}
                </div>
              )}
              {!loading && !error && list.length === 0 && (
                <p className="font-monterat-tipis text-center text-stone-700 py-8">
                  Belum ada service. Tambah service baru di atas.
                </p>
              )}
              {!loading && !error && list.length > 0 && (
                <ul className="space-y-4">
                  {list.map((svc) => {
                    const thumbs = displayThumbs[svc.id] ?? [];
                    const categoryName =
                      categories.find((c) => c.id === svc.category_id)?.name ??
                      `Kategori #${svc.category_id}`;
                    return (
                      <li
                        key={svc.id}
                        className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 sm:p-4 hover:bg-stone-50/80 transition-colors"
                      >
                        <div className="flex flex-row items-start justify-between gap-3 sm:gap-4">
                          <Link
                            href={`/admin/dashboard/services/${svc.id}`}
                            className="flex flex-row items-start gap-2 sm:gap-4 min-w-0 flex-1"
                          >
                            {/* Satu thumbnail acak di samping kiri */}
                            <div className="flex-shrink-0">
                              {thumbs.length > 0 ? (
                                (() => {
                                  const m = thumbs[0];
                                  const url = (m as { url?: string; URL?: string }).url ?? (m as { url?: string; URL?: string }).URL ?? "";
                                  return (
                                    <div className="w-12 h-12 sm:w-20 sm:h-20 rounded-lg sm:rounded-xl bg-stone-200 overflow-hidden">
                                      <img
                                        src={normalizeMediaUrl(url)}
                                        alt=""
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  );
                                })()
                              ) : (
                                <div className="w-12 h-12 sm:w-20 sm:h-20 rounded-lg sm:rounded-xl bg-stone-200 flex items-center justify-center">
                                  <span className="text-stone-700 font-barlow-bold text-sm sm:text-lg">
                                    {svc.name.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                              )}
                            </div>
                            {/* Teks di samping: dikecilin biar muat */}
                            <div className="min-w-0 flex-1 flex flex-col gap-0.5 overflow-hidden">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-barlow-bold text-stone-900 font-semibold text-xs sm:text-[15px] leading-tight truncate">
                                  {svc.name}
                                </span>
                                <span
                                  className={`font-monterat-tipis text-[10px] sm:text-xs font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0 ${
                                    svc.is_active
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-stone-200 text-stone-600"
                                  }`}
                                >
                                  {svc.is_active ? "Aktif" : "Nonaktif"}
                                </span>
                              </div>
                              <p className="font-monterat-tipis text-[11px] sm:text-sm text-stone-700 leading-tight truncate">
                                /{svc.slug}
                              </p>
                              <p className="font-monterat-tipis text-[11px] sm:text-sm text-stone-800 font-medium leading-tight truncate">
                                {categoryName}
                              </p>
                              {svc.description && (
                                <p className="font-monterat-tipis text-[11px] sm:text-sm text-stone-700 line-clamp-2 leading-tight">
                                  {svc.description}
                                </p>
                              )}
                            </div>
                          </Link>
                          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                            <Link
                              href={`/admin/dashboard/services/${svc.id}`}
                              className="font-monterat-tipis inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 sm:py-2 min-h-[44px] sm:min-h-0 sm:px-4 text-xs sm:text-sm font-semibold text-stone-800 bg-white border border-stone-200 hover:bg-stone-50 active:bg-stone-100 transition-colors"
                            >
                              Kelola
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                viewBox="0 0 24 24"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                              </svg>
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(svc.id)}
                              disabled={actioningId === svc.id}
                              className="font-monterat-tipis inline-flex items-center justify-center gap-2 rounded-xl px-3 py-3 sm:py-2 min-h-[44px] sm:min-h-0 text-xs sm:text-sm font-semibold text-stone-800 bg-white border border-stone-200 hover:bg-stone-50 active:bg-stone-100 disabled:opacity-60 transition-colors"
                            >
                              {actioningId === svc.id ? (
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-stone-300 border-t-stone-600" />
                              ) : (
                                <span>{svc.is_active ? "Nonaktifkan" : "Aktifkan"}</span>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(svc.id, svc.name)}
                              disabled={actioningId === svc.id}
                              className="font-monterat-tipis rounded-xl px-3 py-3 sm:py-2 min-h-[44px] sm:min-h-0 text-xs sm:text-sm font-semibold text-red-600 bg-white border border-red-200 hover:bg-red-50 active:bg-red-100 disabled:opacity-60 transition-colors"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
