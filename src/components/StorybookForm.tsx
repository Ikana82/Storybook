import { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, ImagePlus, Trash2 } from 'lucide-react';
import {
  STAGE_DEFINITIONS,
  LAYOUT_RULES_SUMMARY,
} from '../data/storybookStages';
import type { StageKey, StorybookSpec, LayoutSystemId } from '../types/storybook';
import { processReferenceImageFile } from '../utils/exportStorybook';
import { StorySummary } from './StorySummary';

interface StorybookFormProps {
  spec: StorybookSpec;
  currentStage: StageKey;
  onChangeStage: (stage: StageKey) => void;
  onUpdateSpec: (patch: Partial<StorybookSpec>) => void;
  onApproveGenerateAll: () => void;
  onApproveStepByStep: () => void;
  isGenerating: boolean;
  generationProgressText?: string;
}

export function StorybookForm({
  spec,
  currentStage,
  onChangeStage,
  onUpdateSpec,
  onApproveGenerateAll,
  onApproveStepByStep,
  isGenerating,
  generationProgressText,
}: StorybookFormProps) {
  const stageIndex = STAGE_DEFINITIONS.findIndex((s) => s.key === currentStage);
  const activeStage = STAGE_DEFINITIONS[stageIndex >= 0 ? stageIndex : 0];

  const [customText, setCustomText] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const getSpecValue = (key: StageKey): string => {
    switch (key) {
      case 'themeGenre':
        return spec.themeGenre;
      case 'mainCharacter':
        return spec.mainCharacter;
      case 'targetAge':
        return spec.targetAge;
      case 'pageCount':
        return spec.pageCount > 0 ? String(spec.pageCount) : '';
      case 'bookSize':
        return spec.bookSize;
      case 'layoutSystem':
        return spec.layoutSystem;
      case 'illustrationStyle':
        return spec.illustrationStyle;
      case 'textMode':
        return spec.textMode;
      case 'language':
        return spec.language;
      case 'additionalInfo':
        return spec.additionalInfo;
      default:
        return '';
    }
  };

  const currentValue = getSpecValue(activeStage.key);

  useEffect(() => {
    const matchedPreset = activeStage.options.some((opt) => opt.value === currentValue);
    if (currentValue && !matchedPreset && activeStage.allowCustom) {
      setUseCustom(true);
      setCustomText(currentValue);
    } else {
      setUseCustom(false);
      setCustomText(
        activeStage.key === 'layoutSystem' && spec.layoutSystem === 'Custom Layout'
          ? spec.customLayoutNotes || ''
          : ''
      );
    }
  }, [activeStage.key, currentValue, activeStage.allowCustom, activeStage.options, spec.layoutSystem, spec.customLayoutNotes]);

  const applyValue = (val: string) => {
    switch (activeStage.key) {
      case 'themeGenre':
        onUpdateSpec({ themeGenre: val });
        break;
      case 'mainCharacter':
        onUpdateSpec({ mainCharacter: val });
        break;
      case 'targetAge':
        onUpdateSpec({ targetAge: val });
        break;
      case 'pageCount': {
        const parsed = parseInt(val, 10);
        if (!Number.isNaN(parsed)) {
          onUpdateSpec({ pageCount: Math.max(4, Math.min(24, parsed)) });
        }
        break;
      }
      case 'bookSize':
        onUpdateSpec({ bookSize: val });
        break;
      case 'layoutSystem':
        onUpdateSpec({ layoutSystem: val, customLayoutNotes: '' });
        break;
      case 'illustrationStyle':
        onUpdateSpec({ illustrationStyle: val });
        break;
      case 'textMode':
        onUpdateSpec({ textMode: val as 'integrated' | 'separate' });
        break;
      case 'language':
        onUpdateSpec({ language: val });
        break;
      case 'additionalInfo':
        onUpdateSpec({ additionalInfo: val });
        break;
    }
  };

  const handleSelectOption = (value: string) => {
    setUseCustom(false);
    applyValue(value);
  };

  const handleCustomChange = (val: string) => {
    setCustomText(val);
    if (activeStage.key === 'layoutSystem') {
      onUpdateSpec({ layoutSystem: 'Custom Layout', customLayoutNotes: val });
    } else {
      applyValue(val);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const processed = await processReferenceImageFile(file);
      onUpdateSpec({ referenceImage: processed });
      if (!spec.mainCharacter) {
        onUpdateSpec({
          referenceImage: processed,
          mainCharacter: `Karakter sesuai gambar referensi terlampir (${processed.name})`,
        });
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal memuat gambar.');
    }
  };

  const isStageFilled = (key: StageKey): boolean => {
    if (key === 'additionalInfo') return Boolean(spec.additionalInfo);
    if (key === 'confirmation') return false;
    return Boolean(getSpecValue(key));
  };

  const canAdvance =
    activeStage.key === 'additionalInfo' || Boolean(getSpecValue(activeStage.key));

  const goNext = () => {
    if (activeStage.key === 'additionalInfo' && !spec.additionalInfo) {
      onUpdateSpec({
        additionalInfo:
          'Tidak ada catatan khusus; kembangkan alur hangat dengan pesan moral yang sesuai usia.',
      });
    }
    const nextIdx = Math.min(STAGE_DEFINITIONS.length - 1, stageIndex + 1);
    onChangeStage(STAGE_DEFINITIONS[nextIdx].key);
  };

  const goPrev = () => {
    const prevIdx = Math.max(0, stageIndex - 1);
    onChangeStage(STAGE_DEFINITIONS[prevIdx].key);
  };

  return (
    <div className="space-y-6">
      {/* Stage Progress Bar */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="font-semibold text-zinc-900 tabular-nums">
              Tahap {activeStage.stepNumber} dari {STAGE_DEFINITIONS.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeStage.title}</span>
          </div>
          <span className="text-xs text-zinc-500 tabular-nums">
            {Math.round((activeStage.stepNumber / STAGE_DEFINITIONS.length) * 100)}% selesai
          </span>
        </div>

        <div className="grid grid-cols-11 gap-1.5">
          {STAGE_DEFINITIONS.map((stage) => {
            const isCurrent = stage.key === currentStage;
            const filled = isStageFilled(stage.key);
            return (
              <button
                key={stage.key}
                type="button"
                title={`${stage.stepNumber}. ${stage.title}`}
                onClick={() => onChangeStage(stage.key)}
                className={`h-2 rounded-full transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-blue-600'
                    : filled
                      ? 'bg-zinc-900 hover:bg-zinc-700'
                      : 'bg-zinc-200 hover:bg-zinc-300'
                }`}
              />
            );
          })}
        </div>

        <div className="hidden lg:flex items-center justify-between mt-3 pt-3 border-t border-zinc-100 gap-2 overflow-x-auto">
          {STAGE_DEFINITIONS.map((stage) => {
            const isCurrent = stage.key === currentStage;
            const filled = isStageFilled(stage.key);
            return (
              <button
                key={stage.key}
                type="button"
                onClick={() => onChangeStage(stage.key)}
                className={`text-[11px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isCurrent
                    ? 'font-semibold text-blue-600'
                    : filled
                      ? 'font-medium text-zinc-800 hover:text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-600'
                }`}
              >
                <span className="tabular-nums">{stage.stepNumber}.</span> {stage.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage 11: Confirmation Summary */}
      {activeStage.key === 'confirmation' ? (
        <StorySummary
          spec={spec}
          onEditStage={onChangeStage}
          onApproveGenerateAll={onApproveGenerateAll}
          onApproveStepByStep={onApproveStepByStep}
          isGenerating={isGenerating}
          generationProgressText={generationProgressText}
        />
      ) : (
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-zinc-500 mb-1 tabular-nums">
              Pertanyaan {activeStage.stepNumber} · {activeStage.title}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-zinc-900 leading-snug">
              {activeStage.question}
            </h2>
            <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
              {activeStage.helperText}
            </p>
          </div>

          {/* Stage 2: Reference Image Upload */}
          {activeStage.key === 'mainCharacter' && (
            <div className="mt-6 pb-6 border-b border-zinc-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FAFAFB] border border-zinc-200 rounded-xl p-4">
                <div className="flex items-center gap-4 min-w-0">
                  {spec.referenceImage ? (
                    <img
                      src={spec.referenceImage.dataUrl}
                      alt="Referensi karakter"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-lg object-cover border border-zinc-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-white border border-zinc-200 flex items-center justify-center text-zinc-500 shrink-0">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900">
                      {spec.referenceImage
                        ? `Referensi Terpasang: ${spec.referenceImage.name}`
                        : 'Unggah Gambar Referensi Karakter (Opsional)'}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      AI akan membaca wujud karakter pada gambar dan menjaga konsistensinya di seluruh buku.
                    </p>
                    {uploadError && <p className="text-xs text-red-600 mt-1">{uploadError}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {spec.referenceImage && (
                    <button
                      type="button"
                      onClick={() => onUpdateSpec({ referenceImage: null })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-zinc-900 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 cursor-pointer whitespace-nowrap">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{spec.referenceImage ? 'Ganti Gambar' : 'Pilih Gambar'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Option Cards Grid */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {activeStage.options.map((opt) => {
              const selected = !useCustom && currentValue === opt.value;
              const isWatercolorCard =
                activeStage.key === 'illustrationStyle' &&
                opt.value.includes('Watercolor');
              const isEditorialStyleCard =
                activeStage.key === 'illustrationStyle' &&
                opt.value.includes('Classic Editorial');

              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectOption(opt.value)}
                  className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between gap-2 cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600'
                      : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/50'
                  }`}
                >
                  {(isWatercolorCard || isEditorialStyleCard) && (
                    <div className="w-full h-28 rounded-lg overflow-hidden mb-2 border border-zinc-100 bg-zinc-50">
                      <img
                        src={
                          isWatercolorCard
                            ? '/src/assets/images/style_preview_watercolor_1795861833339.jpg'
                            : '/src/assets/images/style_preview_editorial_1795861835491.jpg'
                        }
                        alt={opt.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-3 w-full">
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">{opt.label}</p>
                      <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
                        {opt.description}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        selected
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-zinc-300 bg-white'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                    </span>
                  </div>
                </button>
              );
            })}

            {activeStage.allowCustom && (
              <button
                type="button"
                onClick={() => {
                  setUseCustom(true);
                  if (activeStage.key === 'layoutSystem') {
                    onUpdateSpec({
                      layoutSystem: 'Custom Layout',
                      customLayoutNotes: customText,
                    });
                  }
                }}
                className={`text-left p-4 rounded-xl border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                  useCustom
                    ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600'
                    : 'border-dashed border-zinc-300 bg-white hover:border-zinc-400'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-zinc-900">Custom / Tulis Sendiri</p>
                  <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
                    Masukkan ide, angka, atau aturan khusus Anda sendiri untuk tahap ini.
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                    useCustom
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-zinc-300 bg-white'
                  }`}
                >
                  {useCustom && <Check className="w-3 h-3" />}
                </span>
              </button>
            )}
          </div>

          {/* Custom Input Area */}
          {activeStage.allowCustom && useCustom && (
            <div className="mt-4">
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Tulis Jawaban Custom ({activeStage.title})
              </label>
              {activeStage.key === 'pageCount' ? (
                <input
                  type="number"
                  min={4}
                  max={24}
                  value={customText}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  placeholder={activeStage.customPlaceholder}
                  className="w-full sm:w-64 px-3.5 py-2.5 text-sm border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 tabular-nums"
                />
              ) : (
                <textarea
                  rows={3}
                  value={customText}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  placeholder={activeStage.customPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              )}
            </div>
          )}

          {/* Layout Rule Hint on Stage 6 */}
          {activeStage.key === 'layoutSystem' && spec.layoutSystem && (
            <div className="mt-5 pt-4 border-t border-zinc-100 text-xs text-zinc-600 leading-relaxed">
              <span className="font-semibold text-zinc-900">Catatan Sistem Layout: </span>
              {LAYOUT_RULES_SUMMARY[spec.layoutSystem as LayoutSystemId] ||
                'Mengikuti instruksi tata letak khusus Anda.'}
            </div>
          )}

          {/* Navigation Footer */}
          <div className="mt-8 pt-5 border-t border-zinc-100 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={goPrev}
              disabled={stageIndex === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>

            <div className="flex items-center gap-3">
              {activeStage.key === 'additionalInfo' && (
                <button
                  type="button"
                  onClick={goNext}
                  className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Lewati
                </button>
              )}
              <button
                type="button"
                onClick={goNext}
                disabled={!canAdvance}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  {activeStage.key === 'additionalInfo' ? 'Lihat Ringkasan' : 'Lanjutkan'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
