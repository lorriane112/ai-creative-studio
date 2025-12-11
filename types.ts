// types.ts
export interface EditResponse {
  created: number;
  data: Array<{
    b64_json?: string;
    url?: string;
    revised_prompt?: string;
  }>;
  usage?: {
    total_tokens: number;
    input_tokens: number;
    output_tokens: number;
  };
  error?: {
    message: string;
    type: string;
    param: string;
    code: string;
  };
}

export enum ProcessingStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface ApiConfig {
  apiKey: string;
  endpoint: string;
  model: string;
}

export interface ColorInfo {
    rgb: [number, number, number];
    hex: string;
    name?: string;
    percentage?: number; 
}

export interface ColorAnalysisReport {
    dominantColors: ColorInfo[];
    palette: ColorInfo[]; 
    mood: string;
    recommendation: string;
}
