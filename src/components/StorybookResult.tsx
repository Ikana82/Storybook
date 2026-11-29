import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Download,
  Edit3,
  Layers,
  Save,
  X,
} from 'lucide-react';
import type {
  BackCoverSection,
  BookInfo,
  CharacterProfile,
  ClosingPage,
  CoverSection,
  StorybookProject,
  StorybookSpec,
  StoryPage,
} from '../types/storybook';
import { CharacterReference } from './CharacterReference';
import { StoryPageEditor } from './StoryPageEditor';
import { PromptCard } from './PromptCard';
import { formatCompleteStorybookText, formatNarrationOnly } from '../utils/exportStorybook';

interface StorybookResultProps {
  project: StorybookProject;
  spec: StorybookSpec;
  onUpdateProject: (updated: StorybookProject) => void;
  onReviseSection: (
    targetType: 'bookInfo' | 'character' | 'frontCover' | 'page' | 'closingPage' | 'backCover',
    instruction: string,
    targetData: unknown,
    pageNumber?: number
  ) => Promise<void>;
  onContinueNextPage: () => Promise<void>;
  onGenerateRemainingPages: () => Promise<void>;
  revisingKey: string | null;
  isGeneratingPages: boolean;
  generationProgressText?: string;
}

export function StorybookResult({
  project,
  spec,
  onUpdateProject,
  onReviseSection,
  onContinueNextPage,
  onGenerateRemainingPages,
  revisingKey,
  isGeneratingPages,
  generationProgressText,
}: StorybookResultProps) {
  const [copiedStory, setCopiedStory] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  const [editingBookInfo, setEditingBookInfo] = useState(false);
  const [bookDraft, setBookDraft] = useState<BookInfo>(project.bookInfo);

  const [editingFrontCover, setEditingFrontCover] = useState(false);
  const [frontCoverDraft, setFrontCoverDraft] = useState<CoverSection>(project.frontCover);

  const [editingClosing, setEditingClosing] = useState(false);
  const [closingDraft, setClosingDraft] = useState<ClosingPage | null>(project.closingPage);

  const [editingBackCover, setEditingBackCover] = useState(false);
  const [backCoverDraft, setBackCoverDraft] = useState<BackCoverSection | null>(project.backCover);

  const { bookInfo, characterReference, frontCover, pages, closingPage, backCover } = project;
  const remainingCount = Math.max(0, bookInfo.pageCount - pages.length);
  const isComplete = pages.length >= bookInfo.pageCount && Boolean(closingPage) && Boolean(backCover);

  const copyText = async (text: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setter(true);
    window.setTimeout(() => setter(false), 2000);
  };

  const handleDownloadTxt = () => {
    const content = formatCompleteStorybookText(project);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeTitle = (bookInfo.title || 'storybook').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${safeTitle}-lengkap.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSaveBookInfo = () => {
    onUpdateProject({ ...project, bookInfo: bookDraft });
    setEditingBookInfo(false);
  };

  const handleSaveFrontCover = () => {
    onUpdateProject({ ...project, frontCover: frontCoverDraft });
    setEditingFrontCover(false);
  };

  const handleSaveClosing = () => {
    if (!closingDraft) return;
    onUpdateProject({ ...project, closingPage: closingDraft });
    setEditingClosing(false);
  };

  const handleSaveBackCover = () => {
    if (!backCoverDraft) return;
    onUpdateProject({ ...project, backCover: backCoverDraft });
    setEditingBackCover(false);
  };

  return (
    <div className="space-y-8">
      {/* Top Action & Section Jump Bar */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-zinc-600">
          <a href="#sec-a" className="hover:text-zinc-900 whitespace-nowrap">
            A. Informasi
          </a>
          <a href="#sec-b" className="hover:text-zinc-900 whitespace-nowrap">
            B. Karakter
          </a>
          <a href="#sec-c" className="hover:text-zinc-900 whitespace-nowrap">
            C. Cover Depan
          </a>
          <a href="#sec-d" className="hover:text-zinc-900 whitespace-nowrap">
            D. Halaman Isi ({pages.length}/{bookInfo.pageCount})
          </a>
          {closingPage && (
            <a href="#sec-e" className="hover:text-zinc-900 whitespace-nowrap">
              E. Penutup
            </a>
          )}
          {backCover && (
            <a href="#sec-f" className="hover:text-zinc-900 whitespace-nowrap">
              F. Cover Belakang
            </a>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => copyText(formatNarrationOnly(project), setCopiedStory)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedStory ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedStory ? 'Cerita Tersalin' : 'Copy Story'}</span>
          </button>

          <button
            type="button"
            onClick={() => copyText(formatCompleteStorybookText(project), setCopiedAll)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedAll ? 'Semua Tersalin' : 'Salin Semua Naskah & Prompt'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh (.txt)</span>
          </button>
        </div>
      </div>

      {/* SECTION A: INFORMASI BUKU */}
      <section id="sec-a" className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-zinc-100">
          <div>
            <p className="text-xs font-medium text-zinc-500 mb-1">Bagian A · Informasi Buku</p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-zinc-900">
              {bookInfo.title}
            </h2>
            {bookInfo.subtitle && (
              <p className="mt-1 text-sm text-zinc-600">{bookInfo.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setBookDraft(bookInfo);
              setEditingBookInfo(!editingBookInfo);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Story</span>
          </button>
        </div>

        {editingBookInfo ? (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Judul Buku</label>
                <input
                  type="text"
                  value={bookDraft.title}
                  onChange={(e) => setBookDraft({ ...bookDraft, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Subjudul</label>
                <input
                  type="text"
                  value={bookDraft.subtitle}
                  onChange={(e) => setBookDraft({ ...bookDraft, subtitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Premis Cerita</label>
              <textarea
                rows={3}
                value={bookDraft.premiseSummary}
                onChange={(e) => setBookDraft({ ...bookDraft, premiseSummary: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveBookInfo}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingBookInfo(false)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batal</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-600">
              <span>{bookInfo.genreTheme}</span>
              <span aria-hidden="true">·</span>
              <span>{bookInfo.targetAge}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{bookInfo.pageCount} Halaman Isi</span>
              <span aria-hidden="true">·</span>
              <span>{bookInfo.bookSize}</span>
              <span aria-hidden="true">·</span>
              <span>{bookInfo.layoutSystem}</span>
              <span aria-hidden="true">·</span>
              <span>{bookInfo.language}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div>
                <p className="text-xs font-medium text-zinc-500 mb-1">Gaya Ilustrasi & Mode Teks</p>
                <p className="text-sm text-zinc-900 leading-relaxed">
                  {bookInfo.illustrationStyle} — {bookInfo.textModeLabel}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500 mb-1">Ringkasan Premis</p>
                <p className="text-sm text-zinc-700 leading-relaxed">{bookInfo.premiseSummary}</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* SECTION B: MASTER CHARACTER REFERENCE */}
      <div id="sec-b">
        <CharacterReference
          character={characterReference}
          referenceImage={spec.referenceImage}
          onUpdateManual={(updated: CharacterProfile) =>
            onUpdateProject({ ...project, characterReference: updated })
          }
          onReviseWithAI={(instruction) =>
            onReviseSection('character', instruction, characterReference)
          }
          isRevising={revisingKey === 'character'}
        />
      </div>

      {/* SECTION C: COVER DEPAN */}
      <section id="sec-c" className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-100">
          <div>
            <p className="text-xs font-medium text-zinc-500 mb-1">Bagian C · Cover Depan</p>
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-zinc-900">
              {frontCover.titleText}
            </h3>
            {frontCover.subtitleOrAuthorLine && (
              <p className="text-sm text-zinc-600 mt-0.5">{frontCover.subtitleOrAuthorLine}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setFrontCoverDraft(frontCover);
              setEditingFrontCover(!editingFrontCover);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Cover</span>
          </button>
        </div>

        {editingFrontCover ? (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Judul pada Cover</label>
                <input
                  type="text"
                  value={frontCoverDraft.titleText}
                  onChange={(e) =>
                    setFrontCoverDraft({ ...frontCoverDraft, titleText: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Subjudul / Baris Penulis</label>
                <input
                  type="text"
                  value={frontCoverDraft.subtitleOrAuthorLine}
                  onChange={(e) =>
                    setFrontCoverDraft({ ...frontCoverDraft, subtitleOrAuthorLine: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Deskripsi Adegan Cover</label>
              <textarea
                rows={2}
                value={frontCoverDraft.sceneDescription}
                onChange={(e) =>
                  setFrontCoverDraft({ ...frontCoverDraft, sceneDescription: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Komposisi Cover</label>
              <textarea
                rows={2}
                value={frontCoverDraft.pageComposition}
                onChange={(e) =>
                  setFrontCoverDraft({ ...frontCoverDraft, pageComposition: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Prompt Cover Depan (English)</label>
              <textarea
                rows={4}
                value={frontCoverDraft.imagePrompt}
                onChange={(e) =>
                  setFrontCoverDraft({ ...frontCoverDraft, imagePrompt: e.target.value })
                }
                className="w-full px-3 py-2 font-mono text-xs border border-zinc-300 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveFrontCover}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Cover</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingFrontCover(false)}
                className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-medium text-zinc-500 mb-1">Deskripsi Adegan Cover</p>
                <p className="text-sm text-zinc-700 leading-relaxed">{frontCover.sceneDescription}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500 mb-1">Komposisi Cover</p>
                <p className="text-sm text-zinc-700 leading-relaxed">{frontCover.pageComposition}</p>
              </div>
            </div>

            <PromptCard
              label="Prompt Cover Depan (English)"
              metaText={`Judul: "${frontCover.titleText}" · ${bookInfo.bookSize}`}
              prompt={frontCover.imagePrompt}
              onRegenerate={() =>
                onReviseSection(
                  'frontCover',
                  'Regenerate the Front Cover imagePrompt in English with stronger focal composition and clear title placement for the book title.',
                  frontCover
                )
              }
              isRegenerating={revisingKey === 'frontCover'}
            />
          </div>
        )}
      </section>

      {/* SECTION D: SELURUH HALAMAN ISI */}
      <section id="sec-d" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div>
            <p className="text-xs font-medium text-zinc-500">Bagian D · Naskah & Prompt Halaman Isi</p>
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-zinc-900">
              Halaman Isi ({pages.length} dari {bookInfo.pageCount} Halaman)
            </h3>
          </div>
          {!isComplete && (
            <span className="text-xs font-medium text-zinc-600 tabular-nums">
              Tersisa {remainingCount} halaman isi + Penutup & Cover Belakang
            </span>
          )}
        </div>

        {pages.map((page) => (
          <StoryPageEditor
            key={page.pageNumber}
            page={page}
            totalPages={bookInfo.pageCount}
            layoutSystem={bookInfo.layoutSystem}
            bookSize={bookInfo.bookSize}
            onUpdateManual={(updated: StoryPage) => {
              const nextPages = project.pages.map((p) =>
                p.pageNumber === updated.pageNumber ? updated : p
              );
              onUpdateProject({ ...project, pages: nextPages });
            }}
            onReviseWithAI={(pageNumber, instruction) =>
              onReviseSection(
                'page',
                instruction,
                project.pages.find((p) => p.pageNumber === pageNumber),
                pageNumber
              )
            }
            isRevising={revisingKey === `page-${page.pageNumber}`}
          />
        ))}

        {/* Incremental Continuation Bar */}
        {remainingCount > 0 && (
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                {isGeneratingPages
                  ? generationProgressText || 'Sedang menyusun halaman berikutnya...'
                  : `Siap melanjutkan ke Halaman ${pages.length + 1} dari ${bookInfo.pageCount}`}
              </p>
              <p className="text-xs text-zinc-500 mt-0.5">
                Anda dapat membuat satu halaman berikutnya untuk ditinjau, atau langsung menyelesaikan seluruh sisa halaman.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onContinueNextPage}
                disabled={isGeneratingPages}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Continue to Next Page</span>
              </button>
              <button
                type="button"
                onClick={onGenerateRemainingPages}
                disabled={isGeneratingPages}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Generate All Pages</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* SECTION E: HALAMAN TERAKHIR — PENUTUP DAN PESAN MORAL */}
      {closingPage && (
        <section id="sec-e" className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-100">
            <div>
              <p className="text-xs font-medium text-zinc-500 mb-1">
                Bagian E · Halaman Terakhir — Penutup dan Pesan Moral
              </p>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-zinc-900">
                {closingPage.sceneTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setClosingDraft(closingPage);
                setEditingClosing(!editingClosing);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Penutup</span>
            </button>
          </div>

          {editingClosing && closingDraft ? (
            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Narasi Penutup</label>
                <textarea
                  rows={3}
                  value={closingDraft.closingNarration}
                  onChange={(e) =>
                    setClosingDraft({ ...closingDraft, closingNarration: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Pesan Moral</label>
                <textarea
                  rows={2}
                  value={closingDraft.moralMessage}
                  onChange={(e) =>
                    setClosingDraft({ ...closingDraft, moralMessage: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Prompt Gambar (English)</label>
                <textarea
                  rows={4}
                  value={closingDraft.imagePrompt}
                  onChange={(e) =>
                    setClosingDraft({ ...closingDraft, imagePrompt: e.target.value })
                  }
                  className="w-full px-3 py-2 font-mono text-xs border border-zinc-300 rounded-lg"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveClosing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingClosing(false)}
                  className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div className="bg-[#FAFAFB] border border-zinc-200/80 rounded-xl px-5 py-4 space-y-3">
                <p className="font-serif text-base sm:text-[17px] leading-relaxed text-zinc-900 whitespace-pre-wrap">
                  {closingPage.closingNarration}
                </p>
                <div className="pt-3 border-t border-zinc-200/80">
                  <p className="text-xs font-semibold text-zinc-700 mb-0.5">Pesan Moral</p>
                  <p className="text-sm text-zinc-800 leading-relaxed">{closingPage.moralMessage}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-medium text-zinc-500 mb-1">Deskripsi Adegan</p>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {closingPage.sceneDescription}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-zinc-500 mb-1">Komposisi Halaman</p>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {closingPage.pageComposition}
                  </p>
                </div>
              </div>

              <PromptCard
                label="Prompt Halaman Penutup (English)"
                metaText={`${bookInfo.layoutSystem} · ${bookInfo.bookSize}`}
                prompt={closingPage.imagePrompt}
                onRegenerate={() =>
                  onReviseSection(
                    'closingPage',
                    'Regenerate the closing page English imagePrompt with warm emotional closure and strict character consistency.',
                    closingPage
                  )
                }
                isRegenerating={revisingKey === 'closingPage'}
              />
            </div>
          )}
        </section>
      )}

      {/* SECTION F: COVER BELAKANG */}
      {backCover && (
        <section id="sec-f" className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-100">
            <div>
              <p className="text-xs font-medium text-zinc-500 mb-1">Bagian F · Cover Belakang</p>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-zinc-900">
                Sinopsis & Kalimat Penutup
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setBackCoverDraft(backCover);
                setEditingBackCover(!editingBackCover);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Cover Belakang</span>
            </button>
          </div>

          {editingBackCover && backCoverDraft ? (
            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Sinopsis</label>
                <textarea
                  rows={3}
                  value={backCoverDraft.synopsis}
                  onChange={(e) =>
                    setBackCoverDraft({ ...backCoverDraft, synopsis: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Kalimat Penutup</label>
                <input
                  type="text"
                  value={backCoverDraft.closingSentence}
                  onChange={(e) =>
                    setBackCoverDraft({ ...backCoverDraft, closingSentence: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Prompt Cover Belakang (English)</label>
                <textarea
                  rows={4}
                  value={backCoverDraft.imagePrompt}
                  onChange={(e) =>
                    setBackCoverDraft({ ...backCoverDraft, imagePrompt: e.target.value })
                  }
                  className="w-full px-3 py-2 font-mono text-xs border border-zinc-300 rounded-lg"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveBackCover}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBackCover(false)}
                  className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div className="bg-[#FAFAFB] border border-zinc-200/80 rounded-xl px-5 py-4 space-y-2.5">
                <p className="text-sm text-zinc-800 leading-relaxed whitespace-pre-wrap">
                  {backCover.synopsis}
                </p>
                <p className="font-serif italic text-base text-zinc-900 pt-1">
                  {backCover.closingSentence}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-medium text-zinc-500 mb-1">Deskripsi Adegan</p>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {backCover.sceneDescription}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-zinc-500 mb-1">Komposisi Cover Belakang</p>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {backCover.pageComposition}
                  </p>
                </div>
              </div>

              <PromptCard
                label="Prompt Cover Belakang (English)"
                metaText={`Harmonized with Front Cover · ${bookInfo.bookSize}`}
                prompt={backCover.imagePrompt}
                onRegenerate={() =>
                  onReviseSection(
                    'backCover',
                    'Regenerate the Back Cover English imagePrompt to harmonize visually with the front cover and leave clean space for the synopsis.',
                    backCover
                  )
                }
                isRegenerating={revisingKey === 'backCover'}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
