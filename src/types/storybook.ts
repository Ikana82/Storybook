export type StageKey =
  | 'themeGenre'
  | 'mainCharacter'
  | 'targetAge'
  | 'pageCount'
  | 'bookSize'
  | 'layoutSystem'
  | 'illustrationStyle'
  | 'textMode'
  | 'language'
  | 'additionalInfo'
  | 'confirmation';

export type LayoutSystemId =
  | 'Storybook Cinematic'
  | 'Classic Editorial'
  | 'Clean PNG Illustration'
  | 'Hybrid Storybook'
  | 'Comic Storybook'
  | 'Custom Layout';

export type TextModeId = 'integrated' | 'separate';

export interface UploadedReferenceImage {
  name: string;
  mimeType: string;
  dataUrl: string;
  base64: string;
}

export interface StorybookSpec {
  themeGenre: string;
  mainCharacter: string;
  targetAge: string;
  pageCount: number;
  bookSize: string;
  layoutSystem: LayoutSystemId | string;
  customLayoutNotes?: string;
  illustrationStyle: string;
  textMode: TextModeId | '';
  language: string;
  additionalInfo: string;
  referenceImage?: UploadedReferenceImage | null;
}

export interface CharacterProfile {
  nameAndRole: string;
  age: string;
  facialStructure: string;
  eyesHairSkin: string;
  clothingAndAccessories: string;
  bodyProportions: string;
  signatureTraits: string;
  personalityAndExpression: string;
  colorPalette: string;
  illustrationStyle: string;
  supportingCharacters: string[];
  masterPrompt: string;
}

export interface BookInfo {
  title: string;
  subtitle: string;
  genreTheme: string;
  targetAge: string;
  pageCount: number;
  bookSize: string;
  layoutSystem: string;
  illustrationStyle: string;
  textModeLabel: string;
  language: string;
  premiseSummary: string;
}

export interface CoverSection {
  titleText: string;
  subtitleOrAuthorLine: string;
  sceneDescription: string;
  pageComposition: string;
  imagePrompt: string;
}

export interface StoryPage {
  pageNumber: number;
  sceneTitle: string;
  finalNarration: string;
  sceneDescription: string;
  pageComposition: string;
  imagePrompt: string;
}

export interface ClosingPage {
  sceneTitle: string;
  closingNarration: string;
  moralMessage: string;
  sceneDescription: string;
  pageComposition: string;
  imagePrompt: string;
}

export interface BackCoverSection {
  synopsis: string;
  closingSentence: string;
  sceneDescription: string;
  pageComposition: string;
  imagePrompt: string;
}

export interface PageOutlineItem {
  pageNumber: number;
  sceneTitle: string;
  beatSummary: string;
  emotionalTone: string;
  visualFocus: string;
}

export interface StorybookProject {
  bookInfo: BookInfo;
  characterReference: CharacterProfile;
  frontCover: CoverSection;
  outline: PageOutlineItem[];
  pages: StoryPage[];
  closingPage: ClosingPage | null;
  backCover: BackCoverSection | null;
}

export interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  options?: string[];
  stage?: StageKey;
  readyForApproval?: boolean;
  imagePreview?: string;
  timestamp: number;
}
