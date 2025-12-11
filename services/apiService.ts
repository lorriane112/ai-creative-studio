import { API_ENDPOINT, MODEL_NAME, FIXED_PROMPT, DEFAULT_API_KEY } from '../constants';
import { EditResponse } from '../types';

/**
 * Generic function to call the Edit API
 */
const editImage = async (
  originalImage: File,
  maskBlob: Blob,
  prompt: string
): Promise<string> => {
  const myHeaders = new Headers();
  const token = DEFAULT_API_KEY;
  myHeaders.append("Authorization", `Bearer ${token}`);

  const formdata = new FormData();
  formdata.append("image", originalImage);
  formdata.append("mask", maskBlob, "mask.png");
  formdata.append("prompt", prompt);
  formdata.append("model", MODEL_NAME);
  formdata.append("n", "1");
  formdata.append("response_format", "url");

  const requestOptions: RequestInit = {
    method: 'POST',
    headers: myHeaders,
    body: formdata,
    redirect: 'follow'
  };

  try {
    const response = await fetch(API_ENDPOINT, requestOptions);
    const result: EditResponse = await response.json();

    if (!response.ok) {
      const errorMessage = result.error?.message || `API Error: ${response.statusText}`;
      console.error("API Error details:", result);
      throw new Error(errorMessage);
    }

    if (result.data && result.data.length > 0) {
      const item = result.data[0];
      if (item.url) return item.url;
      if (item.b64_json) return `data:image/png;base64,${item.b64_json}`;
    }
    
    console.error("Unexpected API Response format:", result);
    throw new Error("No image URL or Base64 data returned from the API.");
    
  } catch (error) {
    console.error('API Call Error:', error);
    throw error;
  }
};

/**
 * Uploads the image and mask to the UniAPI endpoint for Object Removal.
 */
export const removeObjectFromImage = async (
  originalImage: File,
  maskBlob: Blob
): Promise<string> => {
  return editImage(originalImage, maskBlob, FIXED_PROMPT);
};

/**
 * Applies AI Beauty filter using a custom prompt.
 * Automatically generates a full-image mask since beauty filters apply to the whole image/face.
 */
export const applyBeautyFilter = async (
  originalImage: File,
  prompt: string
): Promise<string> => {
  // 1. Create a full-size white mask (indicating "edit everything" or "apply to whole area")
  const createFullMask = async (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error("Failed to create canvas context"));
          return;
        }
        // Draw white rectangle covering the whole image
        ctx.fillStyle = '#FFFFFF'; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Failed to create mask blob"));
        }, 'image/png');
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  const fullMaskBlob = await createFullMask(originalImage);
  return editImage(originalImage, fullMaskBlob, prompt);
};

/**
 * Generates an image from text by applying an edit to a blank canvas.
 * This maintains consistency with the API Endpoint path as requested.
 */
export const generateImageFromText = async (prompt: string): Promise<string> => {
    // Create a 1024x1024 blank canvas (black background)
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("Canvas context failed");
    
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const blankBlob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blankBlob) throw new Error("Failed to create blank image canvas");
    
    const blankFile = new File([blankBlob], "generation_canvas.png", { type: "image/png" });

    // Use applyBeautyFilter logic which handles sending the image + a full mask
    // effectively asking the AI to "turn this black square into [prompt]"
    return applyBeautyFilter(blankFile, prompt);
};

/**
 * Transcribes audio file to text using UniAPI
 */
export const transcribeAudio = async (audioFile: File): Promise<string> => {
  const myHeaders = new Headers();
  myHeaders.append("Authorization", `Bearer ${DEFAULT_API_KEY}`);

  const formdata = new FormData();
  formdata.append("file", audioFile);
  formdata.append("model", "gpt-4o-mini-transcribe");

  const requestOptions: RequestInit = {
    method: 'POST',
    headers: myHeaders,
    body: formdata,
    redirect: 'follow'
  };

  try {
    const response = await fetch("https://hk.uniapi.io/v1/audio/transcriptions", requestOptions);
    const result = await response.json();
    
    if (!response.ok) {
       throw new Error(result.error?.message || "Transcription failed");
    }

    if (result.text) {
      return result.text;
    } else {
      throw new Error("No text returned from transcription");
    }
  } catch (error) {
    console.error('Transcription Error:', error);
    throw error;
  }
};