import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { MASTER_SYSTEM_INSTRUCTION, buildSpecContextText } from './src/prompts/masterSkill.ts';
import type {
  StorybookSpec,
  CharacterProfile,
  BookInfo,
  PageOutlineItem,
  StoryPage,
  CoverSection,
  ClosingPage,
  BackCoverSection,
} from './src/types/storybook.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';
const FALLBACK_MODEL_NAME = 'gemini-3.1-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum tersedia di environment server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseJsonSafe<T>(text: string | undefined, fallbackMsg: string): T {
  if (!text) {
    throw new Error(fallbackMsg);
  }
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

function getErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const anyErr = err as { status?: unknown; code?: unknown; cause?: { status?: unknown } };
    const statusCandidate = anyErr.status ?? anyErr.code ?? anyErr.cause?.status;
    if (typeof statusCandidate === 'number' && statusCandidate >= 400 && statusCandidate < 600) {
      return statusCandidate;
    }
  }
  const msg = err instanceof Error ? err.message : '';
  if (msg.includes('503') || msg.toLowerCase().includes('unavailable')) return 503;
  if (msg.includes('429') || msg.toLowerCase().includes('resource_exhausted')) return 429;
  if (msg.includes('403') || msg.toLowerCase().includes('permission_denied')) return 403;
  if (msg.includes('400')) return 400;
  return 500;
}

function extractRetryAfterSeconds(err: unknown): number | null {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const retryInMatch = msg.match(/retry in\s+([\d.]+)s/i);
  if (retryInMatch) {
    return Math.ceil(Number(retryInMatch[1]));
  }
  const retryDelayMatch = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (retryDelayMatch) {
    return Number(retryDelayMatch[1]);
  }
  return null;
}

function isTransientServerError(err: unknown): boolean {
  const status = getErrorStatus(err);
  return status === 503 || status === 502 || status === 504;
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxTransientRetries = 2
) {
  const primaryParams: Parameters<GoogleGenAI['models']['generateContent']>[0] = {
    ...params,
    config: {
      ...params.config,
      ...(params.model === MODEL_NAME
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
    },
  };

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxTransientRetries; attempt++) {
    try {
      return await ai.models.generateContent(primaryParams);
    } catch (error) {
      lastError = error;
      const status = getErrorStatus(error);
      // On 429 (per-model RPM quota exceeded), do NOT burn extra failed retries on the same model;
      // break immediately to try the secondary free-tier model which has a separate RPM bucket.
      if (status === 429) {
        break;
      }
      if (!isTransientServerError(error)) {
        throw error;
      }
      if (attempt < maxTransientRetries) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
      }
    }
  }

  // Fallback to secondary active free-tier model when primary model hits 429 RPM limit or 502/503/504 overload
  const lastStatus = getErrorStatus(lastError);
  if (
    params.model === MODEL_NAME &&
    (lastStatus === 429 || lastStatus === 503 || lastStatus === 502 || lastStatus === 504)
  ) {
    console.warn(
      `Primary model ${MODEL_NAME} returned ${lastStatus}; falling back to ${FALLBACK_MODEL_NAME}.`
    );
    const { thinkingConfig: _ignored, ...restConfig } = primaryParams.config ?? {};
    const fallbackParams: Parameters<GoogleGenAI['models']['generateContent']>[0] = {
      ...params,
      model: FALLBACK_MODEL_NAME,
      config: restConfig,
    };

    try {
      return await ai.models.generateContent(fallbackParams);
    } catch (fallbackErr) {
      // Only retry fallback once if it's a brief transient error or short retryDelay
      const fbStatus = getErrorStatus(fallbackErr);
      const retrySec = extractRetryAfterSeconds(fallbackErr);
      if (isTransientServerError(fallbackErr) || (fbStatus === 429 && retrySec !== null && retrySec <= 10)) {
        const waitMs = Math.min(10000, Math.max(1500, (retrySec ?? 2) * 1000));
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        return await ai.models.generateContent(fallbackParams);
      }
      throw fallbackErr;
    }
  }

  throw lastError ?? new Error('Gagal menghubungi layanan Gemini AI.');
}

interface FormattedApiError {
  httpStatus: number;
  upstreamStatus: number;
  retryable: boolean;
  retryAfterSeconds?: number;
  message: string;
}

function formatApiError(err: unknown, fallbackMessage: string): FormattedApiError {
  const upstreamStatus = getErrorStatus(err);
  const rawMessage = err instanceof Error ? err.message : fallbackMessage;

  // Note: Reverse proxies with proxy_intercept_errors replace 403/502/503/504 with HTML pages
  // (e.g. "Starting Server..." warmup.html). Map those to proxy-safe HTTP error codes (500/401)
  // while preserving exact upstreamStatus & retryable metadata in JSON.
  if (upstreamStatus === 503 || upstreamStatus === 502 || upstreamStatus === 504) {
    return {
      httpStatus: 500,
      upstreamStatus,
      retryable: true,
      message: `Layanan AI sedang sibuk sementara (${upstreamStatus}). Sistem sudah mencoba ulang; silakan klik coba lagi sebentar.`,
    };
  }
  if (upstreamStatus === 429) {
    const retryAfterSeconds = extractRetryAfterSeconds(err) ?? undefined;
    const waitHint = retryAfterSeconds
      ? ` Silakan tunggu sekitar ${retryAfterSeconds} detik lalu coba lagi`
      : ' Silakan tunggu sejenak lalu coba lagi';
    return {
      httpStatus: 429,
      upstreamStatus: 429,
      retryable: false,
      retryAfterSeconds,
      message: `Batas kuota permintaan per menit tercapai (429).${waitHint}, atau pilih API key berbayar di panel Settings > Secrets untuk kuota lebih tinggi.`,
    };
  }
  if (upstreamStatus === 403 || rawMessage.toLowerCase().includes('api_key_invalid')) {
    return {
      httpStatus: 401,
      upstreamStatus,
      retryable: false,
      message:
        'API key tidak valid atau belum memiliki izin. Mohon periksa API key Anda di panel Settings > Secrets.',
    };
  }
  return {
    httpStatus: upstreamStatus === 400 ? 400 : 500,
    upstreamStatus,
    retryable: false,
    message: rawMessage || fallbackMessage,
  };
}

function sendApiError(res: express.Response, err: unknown, fallbackMessage: string) {
  const { httpStatus, upstreamStatus, retryable, retryAfterSeconds, message } = formatApiError(
    err,
    fallbackMessage
  );
  res
    .status(httpStatus)
    .type('application/json; charset=utf-8')
    .json({ error: message, upstreamStatus, retryable, retryAfterSeconds });
}

function buildReferenceImagePart(spec: StorybookSpec) {
  if (!spec.referenceImage?.base64 || !spec.referenceImage?.mimeType) {
    return null;
  }
  return {
    inlineData: {
      mimeType: spec.referenceImage.mimeType,
      data: spec.referenceImage.base64,
    },
  };
}

function getLayoutDirective(spec: StorybookSpec): string {
  switch (spec.layoutSystem) {
    case 'Classic Editorial':
      return 'STRICT CLASSIC EDITORIAL RULE: Narration is the primary focus. Clean crisp white or soft pastel paper background. Simple 2D spot or medium vignette illustration with gentle linework and restrained details. Avoid excessive decoration. NEVER make it a full-bleed cinematic scene.';
    case 'Clean PNG Illustration':
      return 'STRICT CLEAN PNG ILLUSTRATION RULE: Isolated character/subject illustration asset ONLY, NO text, NO letters, clean transparent PNG style on pure white background, no full-scene clutter.';
    case 'Storybook Cinematic':
      return 'STORYBOOK CINEMATIC RULE: Rich full-bleed panoramic picture book illustration, cinematic lighting, depth of field, immersive atmosphere.';
    case 'Hybrid Storybook':
      return 'HYBRID STORYBOOK RULE: Mix full-bleed cinematic scenes for key dramatic/opening beats with clean editorial vignette compositions for quiet dialogue or transitional beats.';
    case 'Comic Storybook':
      return 'COMIC STORYBOOK RULE: Multi-panel sequential comic page layout (2 to 4 clear panels), varied camera angles, dynamic storytelling rhythm.';
    default:
      return `CUSTOM LAYOUT RULE: ${spec.customLayoutNotes || 'Follow the custom layout notes provided in project specifications.'}`;
  }
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Conversational Creative Assistant Endpoint
  app.post('/api/storybook/chat', async (req, res) => {
    try {
      const {
        spec,
        history,
        userMessage,
      }: {
        spec: StorybookSpec;
        history: Array<{ role: string; content: string }>;
        userMessage: string;
      } = req.body;

      const ai = getGeminiClient();
      const imagePart = buildReferenceImagePart(spec);

      const conversationTranscript = (history || [])
        .slice(-14)
        .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n');

      const prompt = `
${buildSpecContextText(spec)}

RECENT CONVERSATION:
${conversationTranscript || '(Percakapan baru dimulai)'}

LATEST USER MESSAGE:
"${userMessage}"

INSTRUCTIONS FOR THIS TURN:
1. Extract any new or updated specifications from the user's message into "specUpdates". Only include fields the user actually provided or clarified in their latest message (leave others empty/omitted).
   - For pageCount, extract an integer (4 to 24) if mentioned.
   - For textMode, map to "integrated" (teks terintegrasi dalam gambar) or "separate" (teks terpisah / layout mandiri) if mentioned.
   - For layoutSystem, map to one of: "Storybook Cinematic", "Classic Editorial", "Clean PNG Illustration", "Hybrid Storybook", "Comic Storybook", or "Custom Layout".
2. Determine the NEXT unanswered stage in order:
   1) themeGenre -> 2) mainCharacter -> 3) targetAge -> 4) pageCount -> 5) bookSize -> 6) layoutSystem -> 7) illustrationStyle -> 8) textMode -> 9) language -> 10) additionalInfo -> 11) confirmation.
3. NEVER re-ask a stage that is already filled in spec or just filled in specUpdates. Skip answered stages automatically.
4. Ask ONLY ONE main question in this turn, warmly in Indonesian (matching the user's language if they write in English), and provide 3 to 5 clear clickable quick-reply "options".
5. If ALL stages 1-10 are now complete, present a concise friendly summary in "assistantMessage", ask for user approval to build the storybook, set "nextStage" to "confirmation", set "readyForApproval" to true, and provide approval options like ["Setujui & Buat Seluruh Buku", "Buat Halaman Demi Halaman", "Ada yang Ingin Saya Ubah"].
6. If the user explicitly asks to generate/make the entire book immediately right now (e.g. "langsung buatkan saja sekarang") AND at least themeGenre & mainCharacter are known (fill sensible defaults for any missing fields in specUpdates if user insists on immediate generation), set "autoStartGeneration" to true.
`;

      const contents = imagePart ? { parts: [imagePart, { text: prompt }] } : prompt;

      const response = await generateContentWithRetry(ai, {
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: MASTER_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              assistantMessage: { type: Type.STRING },
              nextStage: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              readyForApproval: { type: Type.BOOLEAN },
              autoStartGeneration: { type: Type.BOOLEAN },
              specUpdates: {
                type: Type.OBJECT,
                properties: {
                  themeGenre: { type: Type.STRING },
                  mainCharacter: { type: Type.STRING },
                  targetAge: { type: Type.STRING },
                  pageCount: { type: Type.INTEGER },
                  bookSize: { type: Type.STRING },
                  layoutSystem: { type: Type.STRING },
                  customLayoutNotes: { type: Type.STRING },
                  illustrationStyle: { type: Type.STRING },
                  textMode: { type: Type.STRING },
                  language: { type: Type.STRING },
                  additionalInfo: { type: Type.STRING },
                },
              },
            },
            required: ['assistantMessage', 'nextStage', 'options', 'readyForApproval', 'autoStartGeneration'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, 'Gagal memproses respons asisten AI.');
      res.json(parsed);
    } catch (err: unknown) {
      console.error('Chat error:', err);
      sendApiError(res, err, 'Terjadi kesalahan pada server AI.');
    }
  });

  // 2. Generate Foundation: Book Info (A) + Master Character Reference (B) + Front Cover (C) + Exact Page Outline
  app.post('/api/storybook/generate-foundation', async (req, res) => {
    try {
      const { spec }: { spec: StorybookSpec } = req.body;
      const ai = getGeminiClient();
      const imagePart = buildReferenceImagePart(spec);
      const exactPages = Math.max(4, Math.min(24, Number(spec.pageCount) || 8));

      const prompt = `
${buildSpecContextText(spec)}

${getLayoutDirective(spec)}

TASK:
Create the complete architectural foundation for this children's storybook:
1. "bookInfo" (Section A): Compelling title, subtitle, premiseSummary, and exact confirmed metadata. Write bookInfo text in ${spec.language || 'Bahasa Indonesia'}.
2. "characterReference" (Section B): Complete Master Character Reference in ${spec.language || 'Bahasa Indonesia'} for the descriptive fields, AND "masterPrompt" strictly in ENGLISH.
   - If a reference image is attached, analyze it carefully and lock every visual detail (face shape, eyes, hair, skin/fur tone, outfit, colors, accessories, proportions) into "characterReference" and "masterPrompt".
   - "masterPrompt" must include: character name & role, age, facial structure, eyes/hair/skin, clothing & accessories, body proportions, signature traits, personality & expression, color palette, and illustration style (${spec.illustrationStyle}).
3. "frontCover" (Section C):
   - "titleText" MUST contain the exact book title.
   - "imagePrompt" MUST be in ENGLISH, specific, richly composed, matching ${spec.bookSize} aspect ratio and ${spec.illustrationStyle}, embedding the Master Character visual traits and explicitly featuring the book title "${spec.language?.toLowerCase().includes('english') ? 'title' : 'judul buku'}" clearly in the cover composition. No placeholders.
4. "outline": Create EXACTLY ${exactPages} interior page beats (pageNumber 1 through ${exactPages}). Do NOT create ${exactPages + 1} or fewer. Each item needs a cohesive story progression from opening -> rising curiosity/conflict -> climax -> warm resolution.
`;

      const contents = imagePart ? { parts: [imagePart, { text: prompt }] } : prompt;

      const response = await generateContentWithRetry(ai, {
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: MASTER_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bookInfo: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  genreTheme: { type: Type.STRING },
                  targetAge: { type: Type.STRING },
                  pageCount: { type: Type.INTEGER },
                  bookSize: { type: Type.STRING },
                  layoutSystem: { type: Type.STRING },
                  illustrationStyle: { type: Type.STRING },
                  textModeLabel: { type: Type.STRING },
                  language: { type: Type.STRING },
                  premiseSummary: { type: Type.STRING },
                },
                required: [
                  'title',
                  'subtitle',
                  'genreTheme',
                  'targetAge',
                  'pageCount',
                  'bookSize',
                  'layoutSystem',
                  'illustrationStyle',
                  'textModeLabel',
                  'language',
                  'premiseSummary',
                ],
              },
              characterReference: {
                type: Type.OBJECT,
                properties: {
                  nameAndRole: { type: Type.STRING },
                  age: { type: Type.STRING },
                  facialStructure: { type: Type.STRING },
                  eyesHairSkin: { type: Type.STRING },
                  clothingAndAccessories: { type: Type.STRING },
                  bodyProportions: { type: Type.STRING },
                  signatureTraits: { type: Type.STRING },
                  personalityAndExpression: { type: Type.STRING },
                  colorPalette: { type: Type.STRING },
                  illustrationStyle: { type: Type.STRING },
                  supportingCharacters: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  masterPrompt: { type: Type.STRING },
                },
                required: [
                  'nameAndRole',
                  'age',
                  'facialStructure',
                  'eyesHairSkin',
                  'clothingAndAccessories',
                  'bodyProportions',
                  'signatureTraits',
                  'personalityAndExpression',
                  'colorPalette',
                  'illustrationStyle',
                  'supportingCharacters',
                  'masterPrompt',
                ],
              },
              frontCover: {
                type: Type.OBJECT,
                properties: {
                  titleText: { type: Type.STRING },
                  subtitleOrAuthorLine: { type: Type.STRING },
                  sceneDescription: { type: Type.STRING },
                  pageComposition: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                },
                required: [
                  'titleText',
                  'subtitleOrAuthorLine',
                  'sceneDescription',
                  'pageComposition',
                  'imagePrompt',
                ],
              },
              outline: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    pageNumber: { type: Type.INTEGER },
                    sceneTitle: { type: Type.STRING },
                    beatSummary: { type: Type.STRING },
                    emotionalTone: { type: Type.STRING },
                    visualFocus: { type: Type.STRING },
                  },
                  required: ['pageNumber', 'sceneTitle', 'beatSummary', 'emotionalTone', 'visualFocus'],
                },
              },
            },
            required: ['bookInfo', 'characterReference', 'frontCover', 'outline'],
          },
        },
      });

      const data = parseJsonSafe<{
        bookInfo: BookInfo;
        characterReference: CharacterProfile;
        frontCover: CoverSection;
        outline: PageOutlineItem[];
      }>(response.text, 'Gagal menyusun kerangka buku cerita.');

      // Strictly enforce exact pageCount in outline
      data.bookInfo.pageCount = exactPages;
      data.outline = data.outline.slice(0, exactPages);

      res.json(data);
    } catch (err: unknown) {
      console.error('Foundation error:', err);
      sendApiError(res, err, 'Gagal membuat fondasi cerita.');
    }
  });

  // 3. Generate Interior Pages (supports single next page OR batch range)
  app.post('/api/storybook/generate-pages', async (req, res) => {
    try {
      const {
        spec,
        bookInfo,
        characterReference,
        outline,
        existingPages,
        startPage,
        endPage,
        includeClosingAndBackCover,
      }: {
        spec: StorybookSpec;
        bookInfo: BookInfo;
        characterReference: CharacterProfile;
        outline: PageOutlineItem[];
        existingPages: StoryPage[];
        startPage: number;
        endPage: number;
        includeClosingAndBackCover: boolean;
      } = req.body;

      const ai = getGeminiClient();
      const imagePart = buildReferenceImagePart(spec);

      const targetBeats = outline.filter(
        (o) => o.pageNumber >= startPage && o.pageNumber <= endPage
      );

      const priorContext = (existingPages || [])
        .slice(-3)
        .map((p) => `Page ${p.pageNumber} (${p.sceneTitle}): ${p.finalNarration}`)
        .join('\n');

      const textModeRule =
        spec.textMode === 'integrated' && spec.layoutSystem !== 'Clean PNG Illustration'
          ? `TEXT MODE IS INTEGRATED: Every page's English imagePrompt MUST embed that page's EXACT "finalNarration" text verbatim inside clear quotation marks and specify clean readable storybook typography placement inside the composition. Still provide the full finalNarration in the "finalNarration" field.`
          : `TEXT MODE IS SEPARATE / NO TEXT IN IMAGE: Every interior page's English imagePrompt MUST explicitly include "no text, no words, no letters, no watermark" and reserve clean breathing negative space for external layout typography (while still keeping the full narration in "finalNarration").`;

      const prompt = `
${buildSpecContextText(spec)}

BOOK TITLE: ${bookInfo.title}
PREMISE: ${bookInfo.premiseSummary}

LOCKED MASTER CHARACTER REFERENCE (MUST BE CONSISTENT ON EVERY PAGE):
${characterReference.masterPrompt}
Supporting Characters: ${(characterReference.supportingCharacters || []).join('; ') || 'None'}

${getLayoutDirective(spec)}
${textModeRule}

STORY CONTINUITY SO FAR:
${priorContext || '(Beginning of the story)'}

GENERATE EXACTLY THESE INTERIOR PAGES (${startPage} to ${endPage}):
${targetBeats
  .map(
    (b) =>
      `- Page ${b.pageNumber}: ${b.sceneTitle} | Beat: ${b.beatSummary} | Tone: ${b.emotionalTone} | Visual Focus: ${b.visualFocus}`
  )
  .join('\n')}

REQUIREMENTS PER PAGE:
- "finalNarration": Written in ${spec.language || 'Bahasa Indonesia'}, age-appropriate for ${spec.targetAge}, warm, rhythmic, engaging, complete (NEVER truncated or omitted).
- "sceneDescription": Clear visual description of setting, lighting, character action, and emotional expression (in ${spec.language || 'Bahasa Indonesia'}).
- "pageComposition": Layout & framing instructions adhering strictly to ${spec.layoutSystem} and ${spec.bookSize} (varied per page: wide shot, medium two-shot, close-up emotion, over-the-shoulder, etc.).
- "imagePrompt": Complete, standalone, copy-ready ENGLISH prompt including:
  1) Exact illustration style (${spec.illustrationStyle}),
  2) Exact locked visual appearance of the character(s) from the Master Character Reference,
  3) Specific action, posture, facial expression, and environment for THIS page,
  4) Camera angle, lighting, color harmony, and ${spec.layoutSystem} layout framing for ${spec.bookSize},
  5) Text rule compliance (integrated exact verbatim narration OR explicit no-text negative space),
  6) ZERO placeholders.

${
  includeClosingAndBackCover
    ? `ALSO GENERATE:
- "closingPage" (Section E: Halaman Terakhir — Penutup dan Pesan Moral): warm concluding narrative, explicit moralMessage, sceneDescription, pageComposition, and complete ENGLISH imagePrompt.
- "backCover" (Section F: Cover Belakang): engaging synopsis, warm closingSentence, sceneDescription, pageComposition, and complete ENGLISH imagePrompt matching the front cover & character style.`
    : `Set "closingPage" and "backCover" to null because interior pages are not finished yet.`
}
`;

      const contents = imagePart ? { parts: [imagePart, { text: prompt }] } : prompt;

      const response = await generateContentWithRetry(ai, {
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: MASTER_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              pages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    pageNumber: { type: Type.INTEGER },
                    sceneTitle: { type: Type.STRING },
                    finalNarration: { type: Type.STRING },
                    sceneDescription: { type: Type.STRING },
                    pageComposition: { type: Type.STRING },
                    imagePrompt: { type: Type.STRING },
                  },
                  required: [
                    'pageNumber',
                    'sceneTitle',
                    'finalNarration',
                    'sceneDescription',
                    'pageComposition',
                    'imagePrompt',
                  ],
                },
              },
              closingPage: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  sceneTitle: { type: Type.STRING },
                  closingNarration: { type: Type.STRING },
                  moralMessage: { type: Type.STRING },
                  sceneDescription: { type: Type.STRING },
                  pageComposition: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                },
              },
              backCover: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  synopsis: { type: Type.STRING },
                  closingSentence: { type: Type.STRING },
                  sceneDescription: { type: Type.STRING },
                  pageComposition: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                },
              },
            },
            required: ['pages'],
          },
        },
      });

      const result = parseJsonSafe<{
        pages: StoryPage[];
        closingPage?: ClosingPage | null;
        backCover?: BackCoverSection | null;
      }>(response.text, 'Gagal menyusun halaman cerita.');

      res.json(result);
    } catch (err: unknown) {
      console.error('Pages generation error:', err);
      sendApiError(res, err, 'Gagal membuat halaman cerita.');
    }
  });

  // 4. Targeted Revision / Regenerate Endpoint (Edit Story, Edit Character, Edit Page, Regenerate Prompt)
  app.post('/api/storybook/revise', async (req, res) => {
    try {
      const {
        targetType,
        instruction,
        spec,
        bookInfo,
        characterReference,
        targetData,
      }: {
        targetType: 'bookInfo' | 'character' | 'frontCover' | 'page' | 'closingPage' | 'backCover';
        instruction: string;
        spec: StorybookSpec;
        bookInfo: BookInfo;
        characterReference: CharacterProfile;
        targetData: unknown;
      } = req.body;

      const ai = getGeminiClient();
      const imagePart = buildReferenceImagePart(spec);

      const basePrompt = `
${buildSpecContextText(spec)}
BOOK TITLE: ${bookInfo.title}
MASTER CHARACTER REFERENCE: ${characterReference.masterPrompt}
${getLayoutDirective(spec)}

TARGET TO REVISE: ${targetType}
CURRENT DATA:
${JSON.stringify(targetData, null, 2)}

USER REVISION / REGENERATION INSTRUCTION:
"${instruction}"

RULES:
- Modify ONLY what is requested while preserving all approved book specifications and character consistency.
- Any imagePrompt MUST be in rich, copy-ready ENGLISH with zero placeholders, obeying ${spec.layoutSystem}, ${spec.illustrationStyle}, ${spec.bookSize}, and textMode (${spec.textMode}).
- If textMode is "integrated" and layout is not "Clean PNG Illustration", embed the exact finalNarration inside the prompt.
`;

      const contents = imagePart ? { parts: [imagePart, { text: basePrompt }] } : basePrompt;

      let responseSchema;
      if (targetType === 'character') {
        responseSchema = {
          type: Type.OBJECT,
          properties: {
            nameAndRole: { type: Type.STRING },
            age: { type: Type.STRING },
            facialStructure: { type: Type.STRING },
            eyesHairSkin: { type: Type.STRING },
            clothingAndAccessories: { type: Type.STRING },
            bodyProportions: { type: Type.STRING },
            signatureTraits: { type: Type.STRING },
            personalityAndExpression: { type: Type.STRING },
            colorPalette: { type: Type.STRING },
            illustrationStyle: { type: Type.STRING },
            supportingCharacters: { type: Type.ARRAY, items: { type: Type.STRING } },
            masterPrompt: { type: Type.STRING },
          },
          required: [
            'nameAndRole',
            'age',
            'facialStructure',
            'eyesHairSkin',
            'clothingAndAccessories',
            'bodyProportions',
            'signatureTraits',
            'personalityAndExpression',
            'colorPalette',
            'illustrationStyle',
            'supportingCharacters',
            'masterPrompt',
          ],
        };
      } else if (targetType === 'page') {
        responseSchema = {
          type: Type.OBJECT,
          properties: {
            pageNumber: { type: Type.INTEGER },
            sceneTitle: { type: Type.STRING },
            finalNarration: { type: Type.STRING },
            sceneDescription: { type: Type.STRING },
            pageComposition: { type: Type.STRING },
            imagePrompt: { type: Type.STRING },
          },
          required: [
            'pageNumber',
            'sceneTitle',
            'finalNarration',
            'sceneDescription',
            'pageComposition',
            'imagePrompt',
          ],
        };
      } else if (targetType === 'frontCover') {
        responseSchema = {
          type: Type.OBJECT,
          properties: {
            titleText: { type: Type.STRING },
            subtitleOrAuthorLine: { type: Type.STRING },
            sceneDescription: { type: Type.STRING },
            pageComposition: { type: Type.STRING },
            imagePrompt: { type: Type.STRING },
          },
          required: [
            'titleText',
            'subtitleOrAuthorLine',
            'sceneDescription',
            'pageComposition',
            'imagePrompt',
          ],
        };
      } else if (targetType === 'closingPage') {
        responseSchema = {
          type: Type.OBJECT,
          properties: {
            sceneTitle: { type: Type.STRING },
            closingNarration: { type: Type.STRING },
            moralMessage: { type: Type.STRING },
            sceneDescription: { type: Type.STRING },
            pageComposition: { type: Type.STRING },
            imagePrompt: { type: Type.STRING },
          },
          required: [
            'sceneTitle',
            'closingNarration',
            'moralMessage',
            'sceneDescription',
            'pageComposition',
            'imagePrompt',
          ],
        };
      } else if (targetType === 'backCover') {
        responseSchema = {
          type: Type.OBJECT,
          properties: {
            synopsis: { type: Type.STRING },
            closingSentence: { type: Type.STRING },
            sceneDescription: { type: Type.STRING },
            pageComposition: { type: Type.STRING },
            imagePrompt: { type: Type.STRING },
          },
          required: [
            'synopsis',
            'closingSentence',
            'sceneDescription',
            'pageComposition',
            'imagePrompt',
          ],
        };
      } else {
        responseSchema = {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            genreTheme: { type: Type.STRING },
            targetAge: { type: Type.STRING },
            pageCount: { type: Type.INTEGER },
            bookSize: { type: Type.STRING },
            layoutSystem: { type: Type.STRING },
            illustrationStyle: { type: Type.STRING },
            textModeLabel: { type: Type.STRING },
            language: { type: Type.STRING },
            premiseSummary: { type: Type.STRING },
          },
          required: [
            'title',
            'subtitle',
            'genreTheme',
            'targetAge',
            'pageCount',
            'bookSize',
            'layoutSystem',
            'illustrationStyle',
            'textModeLabel',
            'language',
            'premiseSummary',
          ],
        };
      }

      const response = await generateContentWithRetry(ai, {
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: MASTER_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const updated = parseJsonSafe(response.text, 'Gagal merevisi bagian cerita.');
      res.json(updated);
    } catch (err: unknown) {
      console.error('Revise error:', err);
      sendApiError(res, err, 'Gagal merevisi bagian cerita.');
    }
  });

  // Ensure /api/* routes always respond with JSON rather than falling through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).type('application/json; charset=utf-8').json({
      error: 'Endpoint API tidak ditemukan.',
    });
  });

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (req.path.startsWith('/api')) {
        sendApiError(res, err, 'Terjadi kesalahan saat memproses permintaan API.');
        return;
      }
      return next(err);
    }
  );

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    // Initialize Vite asynchronously so /api/* routes and port 3000 are reachable immediately on boot
    const viteReady = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      })
    );
    app.use(async (req, res, next) => {
      try {
        const vite = await viteReady;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Storybook Creator AI server running on http://localhost:${PORT}`);
  });
}

createApp();
