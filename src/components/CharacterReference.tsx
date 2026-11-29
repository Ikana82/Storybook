import { useState } from 'react';
import { Edit3, RefreshCw, Save, X } from 'lucide-react';
import type { CharacterProfile, UploadedReferenceImage } from '../types/storybook';
import { PromptCard } from './PromptCard';

interface CharacterReferenceProps {
  character: CharacterProfile;
  referenceImage?: UploadedReferenceImage | null;
  onUpdateManual: (updated: CharacterProfile) => void;
  onReviseWithAI: (instruction: string) => Promise<void>;
  isRevising: boolean;
}

export function CharacterReference({
  character,
  referenceImage,
  onUpdateManual,
  onReviseWithAI,
  isRevising,
}: CharacterReferenceProps) {
  const [editMode, setEditMode] = useState<'none' | 'manual' | 'ai'>('none');
  const [draft, setDraft] = useState<CharacterProfile>(character);
  const [aiInstruction, setAiInstruction] = useState('');

  const startManualEdit = () => {
    setDraft(character);
    setEditMode('manual');
  };

  const handleSaveManual = () => {
    onUpdateManual(draft);
    setEditMode('none');
  };

  const handleSubmitAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInstruction.trim()) return;
    await onReviseWithAI(aiInstruction.trim());
    setAiInstruction('');
    setEditMode('none');
  };

  const traits: Array<{ label: string; value: string }> = [
    { label: 'Nama & Peran', value: character.nameAndRole },
    { label: 'Usia', value: character.age },
    { label: 'Bentuk Wajah', value: character.facialStructure },
    { label: 'Mata, Rambut & Kulit', value: character.eyesHairSkin },
    { label: 'Pakaian & Aksesori', value: character.clothingAndAccessories },
    { label: 'Proporsi Tubuh', value: character.bodyProportions },
    { label: 'Ciri Khas', value: character.signatureTraits },
    { label: 'Kepribadian & Ekspresi', value: character.personalityAndExpression },
    { label: 'Palet Warna', value: character.colorPalette },
    { label: 'Gaya Ilustrasi', value: character.illustrationStyle },
  ];

  return (
    <section className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-zinc-100">
        <div>
          <p className="text-xs font-medium text-zinc-500 mb-1">Bagian B · Panduan Konsistensi Visual</p>
          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-zinc-900">
            Master Character Reference
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startManualEdit}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Character</span>
          </button>
          <button
            type="button"
            onClick={() => setEditMode(editMode === 'ai' ? 'none' : 'ai')}
            disabled={isRevising}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRevising ? 'animate-spin' : ''}`} />
            <span>Revisi dengan AI</span>
          </button>
        </div>
      </div>

      {editMode === 'ai' && (
        <form onSubmit={handleSubmitAI} className="mt-5 pb-5 border-b border-zinc-100 space-y-3">
          <label className="block text-sm font-medium text-zinc-800">
            Instruksi revisi karakter (AI akan memperbarui detail dan Master Prompt tanpa mengubah spesifikasi buku)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiInstruction}
              onChange={(e) => setAiInstruction(e.target.value)}
              placeholder="Contoh: Tambahkan topi rajut kuning mustard dan ubah tasnya menjadi tas kain kecil..."
              className="flex-1 px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isRevising || !aiInstruction.trim()}
                className="px-4 py-2.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isRevising ? 'Memperbarui...' : 'Terapkan Revisi'}
              </button>
              <button
                type="button"
                onClick={() => setEditMode('none')}
                className="px-3 py-2.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </form>
      )}

      {editMode === 'manual' ? (
        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ['nameAndRole', 'Nama & Peran'],
                ['age', 'Usia'],
                ['facialStructure', 'Bentuk Wajah'],
                ['eyesHairSkin', 'Mata, Rambut & Kulit'],
                ['clothingAndAccessories', 'Pakaian & Aksesori'],
                ['bodyProportions', 'Proporsi Tubuh'],
                ['signatureTraits', 'Ciri Khas'],
                ['personalityAndExpression', 'Kepribadian & Ekspresi'],
                ['colorPalette', 'Palet Warna'],
                ['illustrationStyle', 'Gaya Ilustrasi'],
              ] as Array<[keyof CharacterProfile, string]>
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-zinc-600 mb-1">{label}</label>
                <input
                  type="text"
                  value={String(draft[field] || '')}
                  onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            ))}
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">
              Master Character Reference Prompt (English)
            </label>
            <textarea
              rows={4}
              value={draft.masterPrompt}
              onChange={(e) => setDraft({ ...draft, masterPrompt: e.target.value })}
              className="w-full px-3 py-2 font-mono text-xs border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleSaveManual}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Perubahan</span>
            </button>
            <button
              type="button"
              onClick={() => setEditMode('none')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col lg:flex-row gap-6">
            {referenceImage && (
              <div className="lg:w-52 shrink-0">
                <p className="text-xs font-medium text-zinc-500 mb-2">Gambar Referensi Pengguna</p>
                <div className="aspect-square rounded-xl overflow-hidden border border-zinc-200 bg-zinc-50">
                  <img
                    src={referenceImage.dataUrl}
                    alt="Referensi karakter utama"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="mt-1.5 text-xs text-zinc-500 truncate">{referenceImage.name}</p>
              </div>
            )}

            <dl className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
              {traits.map((item) => (
                <div key={item.label} className="pb-3 border-b border-zinc-100">
                  <dt className="text-xs font-medium text-zinc-500">{item.label}</dt>
                  <dd className="mt-1 text-sm text-zinc-900 leading-relaxed">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {character.supportingCharacters && character.supportingCharacters.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-medium text-zinc-500 mb-2">Karakter Pendukung Konsisten</p>
              <ul className="space-y-1.5 text-sm text-zinc-800">
                {character.supportingCharacters.map((sup, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-zinc-400 tabular-nums">{idx + 1}.</span>
                    <span>{sup}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <PromptCard
            label="Master Character Reference Prompt (English)"
            metaText="Acuan Konsistensi Cover Depan hingga Cover Belakang"
            prompt={character.masterPrompt}
            onRegenerate={() =>
              onReviseWithAI(
                'Regenerate and enrich the English Master Character Reference Prompt while preserving every approved character attribute and exact illustration style.'
              )
            }
            isRegenerating={isRevising}
          />
        </div>
      )}
    </section>
  );
}
