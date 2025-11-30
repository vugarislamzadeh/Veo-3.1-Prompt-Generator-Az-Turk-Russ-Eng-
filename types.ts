export enum ModelVersion {
  STANDARD = 'Standard',
  FAST = 'Fast'
}

export interface VeoTechnicalSpecs {
  aspect_ratio: string;
  negative_prompt: string;
}

export interface VeoPromptResult {
  cinematography: string;
  subject: string;
  action: string;
  lighting_and_atmosphere: string;
  technical: VeoTechnicalSpecs;
}

export interface PromptHistoryItem {
  id: string;
  originalInput: string;
  modelVersion: ModelVersion;
  result: VeoPromptResult;
  timestamp: number;
}
