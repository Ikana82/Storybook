import { useState, useEffect } from 'react';
import { BookOpen, MessageSquare, ListChecks, CheckCircle2, RotateCcw } from 'lucide-react';
import type {
  BackCoverSection,
  BookInfo,
  CharacterProfile,
  ChatMessage,
  ClosingPage,
  CoverSection,
  StageKey,
  StorybookProject,
  StorybookSpec,
  StoryPage,
} from './types/storybook';
import { INITIAL_SPEC, QUICK_PRESETS, STAGE_DEFINITIONS } from './data/storybookStages';
import { storybookAI } from './services/storybookAI';
import { StorybookForm } from './components/StorybookForm';
import { StorybookChat } from './components/StorybookChat';
import { StorybookResult } from './components/StorybookResult';

type WorkspaceView = 'chat' | 'form' | 'result';

const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'assistant',
    stage: 'themeGenre',
    content:
      'Halo! Saya Asisten Kreatif Storybook Anda. Bersama-sama, kita akan merancang buku cerita anak yang utuh—mulai dari konsep cerita, karakter yang konsisten, tata letak halaman, hingga prompt gambar siap salin.\n\nMari kita mulai dari langkah pertama: tema dan genre cerita apa yang ingin Anda buat?',
    options: [
      'Dongeng Anak',
      'Fabel',
      'Cerita Fantasi',
      'Cerita Petualangan',
      'Cerita Edukasi',
      'Cerita Islami',
      'Legenda dan Cerita Rakyat Nusantara',
    ],
    timestamp: Date.now(),
  },
];

const STORAGE_KEY = 'storybook_creator_ai_v1';

export default function App() {
  const [view, setView] = useState<WorkspaceView>('form');
  const [spec, setSpec] = useState<StorybookSpec>(INITIAL_SPEC);
  const [currentStage, setCurrentStage] = useState<StageKey>('themeGenre');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [project, setProject] = useState<StorybookProject | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState('');
  const [revisingKey, setRevisingKey] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Restore saved workspace if available
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved?.spec) setSpec(saved.spec);
      if (saved?.currentStage) setCurrentStage(saved.currentStage);
      if (saved?.project) {
        setProject(saved.project);
        setView('result');
      } else if (saved?.view) {
        setView(saved.view);
      }
      if (Array.isArray(saved?.chatMessages) && saved.chatMessages.length > 0) {
        setChatMessages(saved.chatMessages);
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  useEffect(() => {
    try {
      // Avoid storing huge base64 images if exceeding localStorage quota
      const safeSpec: StorybookSpec = {
        ...spec,
        referenceImage:
          spec.referenceImage && spec.referenceImage.dataUrl.length < 300_000
            ? spec.referenceImage
            : null,
      };
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          view,
          spec: safeSpec,
          currentStage,
          project,
          chatMessages: chatMessages.slice(-25).map((m) => ({ ...m, imagePreview: undefined })),
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [view, spec, currentStage, project, chatMessages]);

  const handleUpdateSpec = (patch: Partial<StorybookSpec>) => {
    setSpec((prev) => ({ ...prev, ...patch }));
  };

  const handleResetProject = () => {
    setSpec(INITIAL_SPEC);
    setCurrentStage('themeGenre');
    setProject(null);
    setChatMessages([
      {
        ...INITIAL_CHAT_MESSAGES[0],
        id: `welcome-${Date.now()}`,
        timestamp: Date.now(),
      },
    ]);
    setErrorBanner('');
    setView('form');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleLoadPreset = (presetSpec: StorybookSpec) => {
    setSpec(presetSpec);
    setCurrentStage('confirmation');
    setProject(null);
    setErrorBanner('');
    setView('form');
  };

  const runGeneration = async (mode: 'all' | 'step-by-step') => {
    setErrorBanner('');
    setIsGenerating(true);
    setGenerationProgress('Menyusun Informasi Buku, Master Character Reference, dan Cover Depan...');

    try {
      const foundation = await storybookAI.generateFoundation(spec);
      const totalPages = foundation.bookInfo.pageCount;

      let assembledProject: StorybookProject = {
        bookInfo: foundation.bookInfo,
        characterReference: foundation.characterReference,
        frontCover: foundation.frontCover,
        outline: foundation.outline,
        pages: [],
        closingPage: null,
        backCover: null,
      };

      setProject(assembledProject);
      setView('result');

      if (mode === 'step-by-step') {
        setGenerationProgress(`Menulis Halaman 1 dari ${totalPages}...`);
        const firstBatch = await storybookAI.generatePages({
          spec,
          bookInfo: foundation.bookInfo,
          characterReference: foundation.characterReference,
          outline: foundation.outline,
          existingPages: [],
          startPage: 1,
          endPage: 1,
          includeClosingAndBackCover: totalPages === 1,
        });

        assembledProject = {
          ...assembledProject,
          pages: firstBatch.pages,
          closingPage: firstBatch.closingPage || null,
          backCover: firstBatch.backCover || null,
        };
        setProject(assembledProject);
      } else {
        const batchSize = 8;
        let currentStart = 1;
        let accumulatedPages: StoryPage[] = [];

        while (currentStart <= totalPages) {
          const currentEnd = Math.min(totalPages, currentStart + batchSize - 1);
          const isFinalBatch = currentEnd >= totalPages;

          setGenerationProgress(
            isFinalBatch
              ? `Menulis Halaman ${currentStart}–${currentEnd}, Penutup Moral, dan Cover Belakang...`
              : `Menulis Halaman ${currentStart}–${currentEnd} dari ${totalPages}...`
          );

          const batchResult = await storybookAI.generatePages({
            spec,
            bookInfo: foundation.bookInfo,
            characterReference: foundation.characterReference,
            outline: foundation.outline,
            existingPages: accumulatedPages,
            startPage: currentStart,
            endPage: currentEnd,
            includeClosingAndBackCover: isFinalBatch,
          });

          accumulatedPages = [...accumulatedPages, ...batchResult.pages].sort(
            (a, b) => a.pageNumber - b.pageNumber
          );

          assembledProject = {
            ...assembledProject,
            pages: accumulatedPages,
            closingPage: batchResult.closingPage ?? assembledProject.closingPage,
            backCover: batchResult.backCover ?? assembledProject.backCover,
          };
          setProject(assembledProject);
          currentStart = currentEnd + 1;
        }
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Terjadi kendala saat menyusun storybook.'
      );
    } finally {
      setIsGenerating(false);
      setGenerationProgress('');
    }
  };

  const handleContinueNextPage = async () => {
    if (!project || isGenerating) return;
    const nextNum = project.pages.length + 1;
    const total = project.bookInfo.pageCount;
    if (nextNum > total) return;

    setErrorBanner('');
    setIsGenerating(true);
    setGenerationProgress(
      nextNum === total
        ? `Menulis Halaman ${nextNum} (terakhir), Penutup Moral, dan Cover Belakang...`
        : `Menulis Halaman ${nextNum} dari ${total}...`
    );

    try {
      const res = await storybookAI.generatePages({
        spec,
        bookInfo: project.bookInfo,
        characterReference: project.characterReference,
        outline: project.outline,
        existingPages: project.pages,
        startPage: nextNum,
        endPage: nextNum,
        includeClosingAndBackCover: nextNum === total,
      });

      const mergedPages = [...project.pages, ...res.pages].sort(
        (a, b) => a.pageNumber - b.pageNumber
      );

      setProject({
        ...project,
        pages: mergedPages,
        closingPage: res.closingPage ?? project.closingPage,
        backCover: res.backCover ?? project.backCover,
      });
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Gagal melanjutkan ke halaman berikutnya.'
      );
    } finally {
      setIsGenerating(false);
      setGenerationProgress('');
    }
  };

  const handleGenerateRemainingPages = async () => {
    if (!project || isGenerating) return;
    const total = project.bookInfo.pageCount;
    let currentStart = project.pages.length + 1;
    if (currentStart > total) return;

    setErrorBanner('');
    setIsGenerating(true);

    try {
      let accumulatedPages = [...project.pages];
      let latestClosing = project.closingPage;
      let latestBackCover = project.backCover;
      const batchSize = 8;

      while (currentStart <= total) {
        const currentEnd = Math.min(total, currentStart + batchSize - 1);
        const isFinalBatch = currentEnd >= total;

        setGenerationProgress(
          isFinalBatch
            ? `Menulis Halaman ${currentStart}–${currentEnd}, Penutup Moral, dan Cover Belakang...`
            : `Menulis Halaman ${currentStart}–${currentEnd} dari ${total}...`
        );

        const res = await storybookAI.generatePages({
          spec,
          bookInfo: project.bookInfo,
          characterReference: project.characterReference,
          outline: project.outline,
          existingPages: accumulatedPages,
          startPage: currentStart,
          endPage: currentEnd,
          includeClosingAndBackCover: isFinalBatch,
        });

        accumulatedPages = [...accumulatedPages, ...res.pages].sort(
          (a, b) => a.pageNumber - b.pageNumber
        );
        if (res.closingPage) latestClosing = res.closingPage;
        if (res.backCover) latestBackCover = res.backCover;

        setProject({
          ...project,
          pages: accumulatedPages,
          closingPage: latestClosing,
          backCover: latestBackCover,
        });

        currentStart = currentEnd + 1;
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Gagal menyelesaikan sisa halaman buku.'
      );
    } finally {
      setIsGenerating(false);
      setGenerationProgress('');
    }
  };

  const handleReviseSection = async (
    targetType: 'bookInfo' | 'character' | 'frontCover' | 'page' | 'closingPage' | 'backCover',
    instruction: string,
    targetData: unknown,
    pageNumber?: number
  ) => {
    if (!project) return;
    const key = targetType === 'page' && pageNumber ? `page-${pageNumber}` : targetType;
    setRevisingKey(key);
    setErrorBanner('');

    try {
      const updated = await storybookAI.reviseSection<unknown>({
        targetType,
        instruction,
        spec,
        bookInfo: project.bookInfo,
        characterReference: project.characterReference,
        targetData,
      });

      if (targetType === 'character') {
        setProject({ ...project, characterReference: updated as CharacterProfile });
      } else if (targetType === 'frontCover') {
        setProject({ ...project, frontCover: updated as CoverSection });
      } else if (targetType === 'closingPage') {
        setProject({ ...project, closingPage: updated as ClosingPage });
      } else if (targetType === 'backCover') {
        setProject({ ...project, backCover: updated as BackCoverSection });
      } else if (targetType === 'bookInfo') {
        setProject({ ...project, bookInfo: updated as BookInfo });
      } else if (targetType === 'page' && pageNumber) {
        const revisedPage = updated as StoryPage;
        setProject({
          ...project,
          pages: project.pages.map((p) => (p.pageNumber === pageNumber ? revisedPage : p)),
        });
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal merevisi bagian cerita.');
    } finally {
      setRevisingKey(null);
    }
  };

  const completedSpecCount = [
    spec.themeGenre,
    spec.mainCharacter,
    spec.targetAge,
    spec.pageCount > 0 ? 'ok' : '',
    spec.bookSize,
    spec.layoutSystem,
    spec.illustrationStyle,
    spec.textMode,
    spec.language,
    spec.additionalInfo,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFB] text-zinc-900">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setView(project ? 'result' : 'form')}
            className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Storybook Creator AI
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
            <button
              type="button"
              onClick={() => setView('form')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                view === 'form' && currentStage !== 'confirmation'
                  ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'hover:text-zinc-950'
              }`}
            >
              Form Bertahap
            </button>
            <button
              type="button"
              onClick={() => setView('chat')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                view === 'chat'
                  ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'hover:text-zinc-950'
              }`}
            >
              Asisten AI
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentStage('confirmation');
                setView('form');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                view === 'form' && currentStage === 'confirmation'
                  ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'hover:text-zinc-950'
              }`}
            >
              Ringkasan
            </button>
            {project && (
              <button
                type="button"
                onClick={() => setView('result')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                  view === 'result'
                    ? 'text-zinc-950 underline underline-offset-8 decoration-2 decoration-blue-600'
                    : 'hover:text-zinc-950'
                }`}
              >
                Hasil Buku
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleResetProject}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Buku Baru</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Global Error Banner */}
        {errorBanner && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-5 py-3.5 text-sm flex items-center justify-between gap-4">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner('')}
              className="text-xs font-semibold text-red-900 underline shrink-0 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Editorial Hero Split (shown during planning/creation before final manuscript view) */}
        {view !== 'result' && !project && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-zinc-500 mb-2">
                  Studio Perancangan Buku Cerita Anak
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 leading-tight">
                  Rancang Buku Cerita Anak dari Ide Awal hingga Prompt Ilustrasi Siap Pakai
                </h1>
                <p className="mt-3 text-sm sm:text-base text-zinc-600 leading-relaxed max-w-2xl">
                  Asisten AI memandu Anda langkah demi langkah menyusun tema, tokoh yang konsisten, aturan tata letak halaman, narasi sesuai usia, dan prompt gambar bahasa Inggris yang detail untuk AI Image Generator.
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-zinc-100">
                <p className="text-xs font-medium text-zinc-500 mb-2.5">
                  Atau muat contoh rancangan cepat untuk langsung meninjau ringkasan:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {QUICK_PRESETS.map((preset) => (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() => handleLoadPreset(preset.spec)}
                      className="text-left p-3 rounded-xl border border-zinc-200 hover:border-blue-600 hover:bg-blue-50/30 transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-zinc-900">{preset.title}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-500 leading-snug">
                        {preset.subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-zinc-200 bg-white min-h-[240px]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/storybook_studio_hero_1795861834465.jpg"
                  alt="Meja studio ilustrasi buku cerita anak dengan sketsa karakter dan cat air"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-zinc-100 text-zinc-600">
                  <BookOpen className="w-8 h-8 mb-2" />
                  <p className="font-serif text-lg font-semibold text-zinc-800">
                    Storybook Creator AI
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Workspace Mode Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-zinc-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => setView('form')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'form'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Form Bertahap (11 Tahap)</span>
            </button>
            <button
              type="button"
              onClick={() => setView('chat')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'chat'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Tanya Jawab Asisten AI</span>
            </button>
            {project && (
              <button
                type="button"
                onClick={() => setView('result')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'result'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Naskah & Prompt Buku</span>
              </button>
            )}
          </div>

          <div className="text-xs text-zinc-500 tabular-nums">
            <span>{completedSpecCount}/10 spesifikasi terisi</span>
            {project && (
              <>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="text-zinc-800 font-medium">
                  {project.pages.length}/{project.bookInfo.pageCount} halaman selesai
                </span>
              </>
            )}
          </div>
        </div>

        {/* Main Workspace Content */}
        {view === 'result' && project ? (
          <StorybookResult
            project={project}
            spec={spec}
            onUpdateProject={setProject}
            onReviseSection={handleReviseSection}
            onContinueNextPage={handleContinueNextPage}
            onGenerateRemainingPages={handleGenerateRemainingPages}
            revisingKey={revisingKey}
            isGeneratingPages={isGenerating}
            generationProgressText={generationProgress}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Primary Interactive Panel */}
            <div className="lg:col-span-8">
              {view === 'chat' ? (
                <StorybookChat
                  spec={spec}
                  messages={chatMessages}
                  onAppendMessage={(msg) => setChatMessages((prev) => [...prev, msg])}
                  onUpdateSpec={handleUpdateSpec}
                  onStageSync={setCurrentStage}
                  onApproveGenerateAll={() => runGeneration('all')}
                  onApproveStepByStep={() => runGeneration('step-by-step')}
                  isGenerating={isGenerating}
                />
              ) : (
                <StorybookForm
                  spec={spec}
                  currentStage={currentStage}
                  onChangeStage={setCurrentStage}
                  onUpdateSpec={handleUpdateSpec}
                  onApproveGenerateAll={() => runGeneration('all')}
                  onApproveStepByStep={() => runGeneration('step-by-step')}
                  isGenerating={isGenerating}
                  generationProgressText={generationProgress}
                />
              )}
            </div>

            {/* Live Specification Brief Sidebar */}
            <aside className="lg:col-span-4 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
              <div className="pb-4 border-b border-zinc-100 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-base font-semibold text-zinc-900">
                    Catatan Proyek
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Tersimpan otomatis dari form & chat
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentStage('confirmation');
                    setView('form');
                  }}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
                >
                  Ringkasan
                </button>
              </div>

              <div className="divide-y divide-zinc-100 mt-1">
                {STAGE_DEFINITIONS.slice(0, 10).map((stage) => {
                  const val = (() => {
                    switch (stage.key) {
                      case 'themeGenre':
                        return spec.themeGenre;
                      case 'mainCharacter':
                        return spec.mainCharacter;
                      case 'targetAge':
                        return spec.targetAge;
                      case 'pageCount':
                        return spec.pageCount > 0 ? `${spec.pageCount} halaman` : '';
                      case 'bookSize':
                        return spec.bookSize;
                      case 'layoutSystem':
                        return spec.customLayoutNotes
                          ? `${spec.layoutSystem} (${spec.customLayoutNotes})`
                          : spec.layoutSystem;
                      case 'illustrationStyle':
                        return spec.illustrationStyle;
                      case 'textMode':
                        return spec.textMode === 'integrated'
                          ? 'Terintegrasi dalam gambar'
                          : spec.textMode === 'separate'
                            ? 'Terpisah (Layout mandiri)'
                            : '';
                      case 'language':
                        return spec.language;
                      case 'additionalInfo':
                        return spec.additionalInfo;
                      default:
                        return '';
                    }
                  })();

                  return (
                    <button
                      key={stage.key}
                      type="button"
                      onClick={() => {
                        setCurrentStage(stage.key);
                        setView('form');
                      }}
                      className="w-full text-left py-2.5 flex items-start justify-between gap-3 hover:bg-zinc-50/70 transition-colors rounded px-1 -mx-1 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-zinc-500 tabular-nums">
                          {stage.stepNumber}. {stage.title}
                        </p>
                        <p
                          className={`text-xs mt-0.5 line-clamp-2 ${
                            val ? 'text-zinc-900 font-medium' : 'text-zinc-400'
                          }`}
                        >
                          {val || 'Belum ditentukan'}
                        </p>
                      </div>
                      {val && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-1" />
                      )}
                    </button>
                  );
                })}
              </div>

              {spec.referenceImage && (
                <div className="mt-4 pt-4 border-t border-zinc-100 flex items-center gap-3">
                  <img
                    src={spec.referenceImage.dataUrl}
                    alt="Referensi karakter"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover border border-zinc-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-zinc-500">Referensi Gambar</p>
                    <p className="text-xs text-zinc-800 truncate">{spec.referenceImage.name}</p>
                  </div>
                </div>
              )}

              {isGenerating && (
                <div className="mt-4 pt-4 border-t border-zinc-100 text-xs font-medium text-blue-700">
                  {generationProgress}
                </div>
              )}
            </aside>
          </div>
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <span>Storybook Creator AI</span>
          <span>Asisten Perancangan Naskah & Prompt Ilustrasi Buku Cerita Anak</span>
        </div>
      </footer>
    </div>
  );
}
