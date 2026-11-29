import { useState } from 'react';
import { Edit3, RefreshCw, Save, X } from 'lucide-react';
import type { StoryPage } from '../types/storybook';
import { PromptCard } from './PromptCard';

interface StoryPageEditorProps {
  page: StoryPage;
  totalPages: number;
  layoutSystem: string;
  bookSize: string;
  onUpdateManual: (updated: StoryPage) => void;
  onReviseWithAI: (pageNumber: number, instruction: string) => Promise<void>;
  isRevising: boolean;
}

export function StoryPageEditor({
  page,
  totalPages,
  layoutSystem,
  bookSize,
  onUpdateManual,
  onReviseWithAI,
  isRevising,
}: StoryPageEditorProps) {
  const [editMode, setEditMode] = useState<'none' | 'manual' | 'ai'>('none');
  const [draft, setDraft] = useState<StoryPage>(page);
  const [aiInstruction, setAiInstruction] = useState('');

  const openManual = () => {
    setDraft(page);
    setEditMode('manual');
  };

  const handleSaveManual = () => {
    onUpdateManual(draft);
    setEditMode('none');
  };

  const handleSubmitAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInstruction.trim()) return;
    await onReviseWithAI(page.pageNumber, aiInstruction.trim());
    setAiInstruction('');
    setEditMode('none');
  };

  return (
    <article className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-100">
        <div>
          <p className="text-xs font-medium text-zinc-500 tabular-nums mb-1">
            Halaman {page.pageNumber} dari {totalPages} · {layoutSystem}
          </p>
          <h4 className="font-serif text-xl font-semibold text-zinc-900">
            {page.sceneTitle}
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openManual}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Page</span>
          </button>
          <button
            type="button"
            onClick={() => setEditMode(editMode === 'ai' ? 'none' : 'ai')}
            disabled={isRevising}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRevising ? 'animate-spin' : ''}`} />
            <span>Revisi Halaman</span>
          </button>
        </div>
      </div>

      {editMode === 'ai' && (
        <form onSubmit={handleSubmitAI} className="mt-4 pb-4 border-b border-zinc-100 space-y-2.5">
          <label className="block text-xs font-medium text-zinc-700">
            Instruksi revisi untuk Halaman {page.pageNumber} (hanya halaman ini yang diubah):
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiInstruction}
              onChange={(e) => setAiInstruction(e.target.value)}
              placeholder="Contoh: Buat narasi lebih puitis dan ubah sudut kamera menjadi close-up wajah karakter..."
              className="flex-1 px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isRevising || !aiInstruction.trim()}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isRevising ? 'Merevisi...' : 'Terapkan'}
              </button>
              <button
                type="button"
                onClick={() => setEditMode('none')}
                className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </form>
      )}

      {editMode === 'manual' ? (
        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Judul Adegan</label>
            <input
              type="text"
              value={draft.sceneTitle}
              onChange={(e) => setDraft({ ...draft, sceneTitle: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Narasi Final</label>
            <textarea
              rows={3}
              value={draft.finalNarration}
              onChange={(e) => setDraft({ ...draft, finalNarration: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Deskripsi Adegan</label>
              <textarea
                rows={3}
                value={draft.sceneDescription}
                onChange={(e) => setDraft({ ...draft, sceneDescription: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Komposisi Halaman</label>
              <textarea
                rows={3}
                value={draft.pageComposition}
                onChange={(e) => setDraft({ ...draft, pageComposition: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Prompt Gambar (English)</label>
            <textarea
              rows={4}
              value={draft.imagePrompt}
              onChange={(e) => setDraft({ ...draft, imagePrompt: e.target.value })}
              className="w-full px-3 py-2 font-mono text-xs border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleSaveManual}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Halaman</span>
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
        <div className="mt-5 space-y-5">
          {/* Narasi Final */}
          <div>
            <p className="text-xs font-medium text-zinc-500 mb-1.5">Narasi Final</p>
            <div className="bg-[#FAFAFB] border border-zinc-200/80 rounded-xl px-5 py-4">
              <p className="font-serif text-base sm:text-[17px] leading-relaxed text-zinc-900 whitespace-pre-wrap">
                {page.finalNarration}
              </p>
            </div>
          </div>

          {/* Deskripsi Adegan & Komposisi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
            <div>
              <p className="text-xs font-medium text-zinc-500 mb-1">Deskripsi Adegan</p>
              <p className="text-sm text-zinc-700 leading-relaxed">{page.sceneDescription}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-500 mb-1">Komposisi Halaman</p>
              <p className="text-sm text-zinc-700 leading-relaxed">{page.pageComposition}</p>
            </div>
          </div>

          {/* Prompt Gambar */}
          <PromptCard
            label={`Prompt Gambar Halaman ${page.pageNumber} (English)`}
            metaText={`${layoutSystem} · ${bookSize}`}
            prompt={page.imagePrompt}
            onRegenerate={() =>
              onReviseWithAI(
                page.pageNumber,
                'Regenerate the English imagePrompt with fresh camera angle, richer lighting, and strict character & layout consistency while keeping the narration intact.'
              )
            }
            isRegenerating={isRevising}
          />
        </div>
      )}
    </article>
  );
}
