import { ArrowRight, BookOpen, CheckCircle2, Edit2, Layers } from 'lucide-react';
import type { StageKey, StorybookSpec, LayoutSystemId } from '../types/storybook';
import { LAYOUT_RULES_SUMMARY } from '../data/storybookStages';

interface StorySummaryProps {
  spec: StorybookSpec;
  onEditStage: (stage: StageKey) => void;
  onApproveGenerateAll: () => void;
  onApproveStepByStep: () => void;
  isGenerating: boolean;
  generationProgressText?: string;
}

export function StorySummary({
  spec,
  onEditStage,
  onApproveGenerateAll,
  onApproveStepByStep,
  isGenerating,
  generationProgressText,
}: StorySummaryProps) {
  const layoutNote =
    LAYOUT_RULES_SUMMARY[spec.layoutSystem as LayoutSystemId] ||
    spec.customLayoutNotes ||
    'Sesuai spesifikasi layout pengguna.';

  const rows: Array<{ label: string; value: string; stage: StageKey }> = [
    { label: '1. Tema & Genre', value: spec.themeGenre || '-', stage: 'themeGenre' },
    { label: '2. Tokoh Utama', value: spec.mainCharacter || '-', stage: 'mainCharacter' },
    { label: '3. Target Usia', value: spec.targetAge || '-', stage: 'targetAge' },
    {
      label: '4. Jumlah Halaman Isi',
      value: spec.pageCount > 0 ? `${spec.pageCount} halaman isi` : '-',
      stage: 'pageCount',
    },
    { label: '5. Ukuran Buku', value: spec.bookSize || '-', stage: 'bookSize' },
    {
      label: '6. Sistem Layout',
      value: spec.customLayoutNotes
        ? `${spec.layoutSystem} (${spec.customLayoutNotes})`
        : spec.layoutSystem || '-',
      stage: 'layoutSystem',
    },
    { label: '7. Gaya Ilustrasi', value: spec.illustrationStyle || '-', stage: 'illustrationStyle' },
    {
      label: '8. Mode Teks',
      value:
        spec.textMode === 'integrated'
          ? 'Teks Terintegrasi dalam Gambar'
          : spec.textMode === 'separate'
            ? 'Teks Terpisah (Layout Mandiri)'
            : '-',
      stage: 'textMode',
    },
    { label: '9. Bahasa Cerita', value: spec.language || '-', stage: 'language' },
    {
      label: '10. Informasi Tambahan',
      value: spec.additionalInfo || 'Tidak ada catatan tambahan',
      stage: 'additionalInfo',
    },
  ];

  const isReady =
    Boolean(spec.themeGenre) &&
    Boolean(spec.mainCharacter) &&
    Boolean(spec.targetAge) &&
    spec.pageCount > 0 &&
    Boolean(spec.bookSize) &&
    Boolean(spec.layoutSystem) &&
    Boolean(spec.illustrationStyle) &&
    Boolean(spec.textMode) &&
    Boolean(spec.language);

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
      <div className="pb-5 border-b border-zinc-100">
        <p className="text-xs font-medium text-zinc-500 mb-1">
          Tahap 11 · Ringkasan & Konfirmasi Rancangan
        </p>
        <h2 className="font-serif text-2xl font-semibold text-zinc-900">
          Spesifikasi Proyek Storybook Anda
        </h2>
        <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
          Periksa kembali rancangan buku sebelum AI menyusun Master Character Reference, Cover Depan, seluruh halaman isi, Penutup, dan Cover Belakang.
        </p>
      </div>

      {spec.referenceImage && (
        <div className="mt-5 flex items-center gap-4 pb-5 border-b border-zinc-100">
          <img
            src={spec.referenceImage.dataUrl}
            alt="Referensi karakter"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-xl object-cover border border-zinc-200 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-medium text-zinc-500">Gambar Referensi Karakter Terlampir</p>
            <p className="text-sm font-medium text-zinc-900 truncate">{spec.referenceImage.name}</p>
            <p className="text-xs text-zinc-500">
              Identitas visual karakter pada gambar ini akan dikunci sebagai acuan utama.
            </p>
          </div>
        </div>
      )}

      <dl className="divide-y divide-zinc-100 mt-2">
        {rows.map((row) => (
          <div
            key={row.stage}
            className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
          >
            <dt className="text-xs font-medium text-zinc-500 sm:w-52 shrink-0">{row.label}</dt>
            <dd className="text-sm text-zinc-900 flex-1 leading-relaxed">{row.value}</dd>
            <button
              type="button"
              onClick={() => onEditStage(row.stage)}
              disabled={isGenerating}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 self-start sm:self-center shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Edit2 className="w-3 h-3" />
              <span>Ubah</span>
            </button>
          </div>
        ))}
      </dl>

      {spec.layoutSystem && (
        <div className="mt-5 pt-4 border-t border-zinc-100 text-xs text-zinc-600 leading-relaxed">
          <span className="font-semibold text-zinc-800">Aturan Layout Aktif: </span>
          {layoutNote}
        </div>
      )}

      <div className="mt-6 pt-6 border-t border-zinc-200">
        {!isReady ? (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            Masih ada beberapa spesifikasi wajib yang belum diisi. Klik tombol Ubah di atas untuk melengkapi sebelum menyusun buku.
          </p>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="text-xs text-zinc-600">
              {isGenerating ? (
                <span className="font-medium text-blue-700">
                  {generationProgressText || 'AI sedang menyusun naskah dan prompt buku cerita...'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-zinc-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Semua spesifikasi siap. Pilih cara pembuatan buku Anda:</span>
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onApproveStepByStep}
                disabled={isGenerating}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Buat Halaman Demi Halaman</span>
              </button>
              <button
                type="button"
                onClick={onApproveGenerateAll}
                disabled={isGenerating}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>{isGenerating ? 'Sedang Menyusun...' : 'Setujui & Buat Seluruh Buku'}</span>
                {!isGenerating && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
