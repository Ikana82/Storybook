import type {
  StorybookSpec,
  BookInfo,
  CharacterProfile,
  CoverSection,
  PageOutlineItem,
  StoryPage,
  ClosingPage,
  BackCoverSection,
  StageKey,
} from '../types/storybook';

export interface ChatTurnResponse {
  assistantMessage: string;
  nextStage: StageKey;
  options: string[];
  readyForApproval: boolean;
  autoStartGeneration: boolean;
  specUpdates?: Partial<StorybookSpec>;
}

export interface FoundationResponse {
  bookInfo: BookInfo;
  characterReference: CharacterProfile;
  frontCover: CoverSection;
  outline: PageOutlineItem[];
}

export interface GeneratePagesResponse {
  pages: StoryPage[];
  closingPage?: ClosingPage | null;
  backCover?: BackCoverSection | null;
}

class NonRetryableHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);

async function postJson<T>(url: string, body: unknown, maxRetries = 3): Promise<T> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        return (await response.json()) as T;
      }

      const payload = await response.json().catch(() => ({}));
      const errorMessage =
        payload?.error || `Permintaan gagal dengan status HTTP ${response.status}.`;

      if (RETRYABLE_STATUS_CODES.has(response.status) && attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
        continue;
      }

      throw new NonRetryableHttpError(errorMessage, response.status);
    } catch (error) {
      if (error instanceof NonRetryableHttpError || attempt === maxRetries) {
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }

  throw new Error('Permintaan ke server AI gagal setelah beberapa percobaan.');
}

export const storybookAI = {
  sendChatTurn(params: {
    spec: StorybookSpec;
    history: Array<{ role: string; content: string }>;
    userMessage: string;
  }): Promise<ChatTurnResponse> {
    return postJson<ChatTurnResponse>('/api/storybook/chat', params);
  },

  generateFoundation(spec: StorybookSpec): Promise<FoundationResponse> {
    return postJson<FoundationResponse>('/api/storybook/generate-foundation', { spec });
  },

  generatePages(params: {
    spec: StorybookSpec;
    bookInfo: BookInfo;
    characterReference: CharacterProfile;
    outline: PageOutlineItem[];
    existingPages: StoryPage[];
    startPage: number;
    endPage: number;
    includeClosingAndBackCover: boolean;
  }): Promise<GeneratePagesResponse> {
    return postJson<GeneratePagesResponse>('/api/storybook/generate-pages', params);
  },

  reviseSection<T>(params: {
    targetType: 'bookInfo' | 'character' | 'frontCover' | 'page' | 'closingPage' | 'backCover';
    instruction: string;
    spec: StorybookSpec;
    bookInfo: BookInfo;
    characterReference: CharacterProfile;
    targetData: unknown;
  }): Promise<T> {
    return postJson<T>('/api/storybook/revise', params);
  },
};
