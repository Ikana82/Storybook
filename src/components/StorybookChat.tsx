import { useState, useRef, useEffect } from 'react';
import { BookOpen, ImagePlus, Layers, Send, Trash2 } from 'lucide-react';
import type { ChatMessage, StageKey, StorybookSpec } from '../types/storybook';
import { storybookAI } from '../services/storybookAI';
import { processReferenceImageFile } from '../utils/exportStorybook';

interface StorybookChatProps {
  spec: StorybookSpec;
  messages: ChatMessage[];
  onAppendMessage: (msg: ChatMessage) => void;
  onUpdateSpec: (patch: Partial<StorybookSpec>) => void;
  onStageSync: (stage: StageKey) => void;
  onApproveGenerateAll: () => void;
  onApproveStepByStep: () => void;
  isGenerating: boolean;
}

export function StorybookChat({
  spec,
  messages,
  onAppendMessage,
  onUpdateSpec,
  onStageSync,
  onApproveGenerateAll,
  onApproveStepByStep,
  isGenerating,
}: StorybookChatProps) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending || isGenerating) return;

    if (trimmed === 'Setujui & Buat Seluruh Buku') {
      onApproveGenerateAll();
      return;
    }
    if (trimmed === 'Buat Halaman Demi Halaman') {
      onApproveStepByStep();
      return;
    }

    setError('');
    setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };
    onAppendMessage(userMsg);
    setIsSending(true);

    try {
      const historyPayload = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const result = await storybookAI.sendChatTurn({
        spec,
        history: historyPayload,
        userMessage: trimmed,
      });

      let mergedSpec = { ...spec };
      if (result.specUpdates) {
        const cleanPatch: Partial<StorybookSpec> = {};
        const u = result.specUpdates;
        if (u.themeGenre) cleanPatch.themeGenre = u.themeGenre;
        if (u.mainCharacter) cleanPatch.mainCharacter = u.mainCharacter;
        if (u.targetAge) cleanPatch.targetAge = u.targetAge;
        if (u.pageCount && Number(u.pageCount) > 0) {
          cleanPatch.pageCount = Math.max(4, Math.min(24, Number(u.pageCount)));
        }
        if (u.bookSize) cleanPatch.bookSize = u.bookSize;
        if (u.layoutSystem) cleanPatch.layoutSystem = u.layoutSystem;
        if (u.customLayoutNotes) cleanPatch.customLayoutNotes = u.customLayoutNotes;
        if (u.illustrationStyle) cleanPatch.illustrationStyle = u.illustrationStyle;
        if (u.textMode === 'integrated' || u.textMode === 'separate') {
          cleanPatch.textMode = u.textMode;
        }
        if (u.language) cleanPatch.language = u.language;
        if (u.additionalInfo) cleanPatch.additionalInfo = u.additionalInfo;

        onUpdateSpec(cleanPatch);
        mergedSpec = { ...mergedSpec, ...cleanPatch };
      }

      if (result.nextStage) {
        onStageSync(result.nextStage);
      }

      onAppendMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: result.assistantMessage,
        options: result.options || [],
        stage: result.nextStage,
        readyForApproval: result.readyForApproval,
        timestamp: Date.now(),
      });

      if (result.autoStartGeneration && mergedSpec.themeGenre && mergedSpec.mainCharacter) {
        onApproveGenerateAll();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghubungi asisten AI.');
    } finally {
      setIsSending(false);
    }
  };

  const handleImageAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const processed = await processReferenceImageFile(file);
      onUpdateSpec({ referenceImage: processed });
      onAppendMessage({
        id: `u-img-${Date.now()}`,
        role: 'user',
        content: `Saya mengunggah gambar referensi karakter: ${processed.name}. Mohon jadikan acuan visual utama karakter.`,
        imagePreview: processed.dataUrl,
        timestamp: Date.now(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat gambar referensi.');
    }
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl flex flex-col h-[660px] overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            Asisten Kreatif Storybook
          </h2>
          <p className="text-xs text-zinc-500">
            Jawab satu per satu atau ceritakan ide Anda langsung—spesifikasi otomatis tersimpan.
          </p>
        </div>

        {spec.referenceImage && (
          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <img
              src={spec.referenceImage.dataUrl}
              alt="Referensi"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded object-cover border border-zinc-200"
            />
            <span className="truncate max-w-[140px]">{spec.referenceImage.name}</span>
            <button
              type="button"
              onClick={() => onUpdateSpec({ referenceImage: null })}
              title="Hapus gambar referensi"
              className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
        {messages.map((msg, idx) => {
          const isLatestAssistant =
            msg.role === 'assistant' && idx === messages.length - 1 && !isSending;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-zinc-900 text-white'
                    : 'bg-[#F4F5F7] text-zinc-900 border border-zinc-200/70'
                }`}
              >
                {msg.imagePreview && (
                  <img
                    src={msg.imagePreview}
                    alt="Referensi karakter diunggah"
                    referrerPolicy="no-referrer"
                    className="w-40 h-40 object-cover rounded-lg mb-2.5 border border-white/20"
                  />
                )}
                {msg.content}
              </div>

              {/* Quick Options for Latest Assistant Turn */}
              {isLatestAssistant && msg.options && msg.options.length > 0 && !msg.readyForApproval && (
                <div className="mt-3 flex flex-wrap gap-2 max-w-[90%]">
                  {msg.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => sendMessage(opt)}
                      disabled={isGenerating}
                      className="px-3.5 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 rounded-lg hover:border-blue-600 hover:text-blue-700 transition-colors text-left cursor-pointer disabled:opacity-50"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}

              {/* Approval Action Buttons when Summary Ready */}
              {isLatestAssistant && msg.readyForApproval && (
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onApproveGenerateAll}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Setujui & Buat Seluruh Buku</span>
                  </button>
                  <button
                    type="button"
                    onClick={onApproveStepByStep}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-50 cursor-pointer"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Buat Halaman Demi Halaman</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-start">
            <div className="bg-[#F4F5F7] border border-zinc-200/70 rounded-2xl px-4 py-3 text-xs text-zinc-500">
              Asisten sedang merangkum dan menyiapkan pertanyaan berikutnya...
            </div>
          </div>
        )}

        {error && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-4 border-t border-zinc-200 bg-[#FAFAFB] flex items-center gap-2.5"
      >
        <label
          title="Unggah gambar referensi karakter"
          className="p-2.5 text-zinc-600 hover:text-zinc-900 bg-white border border-zinc-200 rounded-lg cursor-pointer shrink-0 transition-colors"
        >
          <ImagePlus className="w-4 h-4" />
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageAttach}
            className="hidden"
          />
        </label>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isSending || isGenerating}
          placeholder="Tulis jawaban, ide tokoh, atau minta perubahan..."
          className="flex-1 px-4 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={!input.trim() || isSending || isGenerating}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Kirim</span>
        </button>
      </form>
    </div>
  );
}
