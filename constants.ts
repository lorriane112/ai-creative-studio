// In a real production app, use import.meta.env.VITE_API_KEY
// For this demo, we set the default placeholder as requested.
export const DEFAULT_API_KEY = "sk-D6u0n3fXqPm5vKr_3oFXhpjL5cmrQSuovhIRUdK7W6mQogtXxFo7sdmqi40"; 

export const API_ENDPOINT = "https://hk.uniapi.io/v1/images/edits";

export const MODEL_NAME = "gemini-nano-banana-2";

// Fixed prompt as requested for object removal/clean up
export const FIXED_PROMPT = "Inpaint the white areas of the provided mask and fill them naturally. Preserve the black areas unchanged.";

// Beauty Prompts
export const BEAUTY_PROMPTS = {
  SMOOTHING: "Professional skin retouching, soft skin, smart smoothing, reducing roughness and noise, high fidelity, ultra-detailed, retaining realistic skin pores and micro-textures, natural skin grain, no plastic look, 8k resolution.",
  WHITENING: "Bright and even skin tone, porcelain complexion, luminous and radiant skin, subtle color correction, fair skin, strictly preserving facial contours and natural lighting shadows, avoiding over-exposure, authentic facial structure.",
  BLEMISH: "Flawless skin processing, remove acne and blemishes, erase dark circles and heavy eye bags, soften nasolabial folds, clear complexion, while retaining original facial identity and characteristic features, no facial distortion, photorealistic representation."
};

// Image Generation Styles
export const IMAGE_STYLES: Record<string, string> = {
  "style_photography": ", photorealistic, raw photo, 8k resolution, highly detailed, sharp focus, cinematic lighting, shot on 35mm lens, depth of field",
  "style_anime_illustration": ", anime illustration, masterpiece, best quality, highly detailed, vibrant colors, intricate details, 4k wallpaper, dynamic lighting",
  "style_anime_2d": ", anime screencap, studio anime style, cel shading, flat color, 2D, high fidelity, broadcast quality",
  "style_ghibli": ", Studio Ghibli style, Hayao Miyazaki, anime scenery, watercolor texture, soft colors, lush green, picturesque, peaceful atmosphere",
  "style_oil_painting": ", oil painting, heavy impasto, brush strokes, textured canvas, classical art, vivid colors, artistic composition",
  "style_ink_wash": ", Chinese ink wash painting, splashing ink, black and white, negative space, traditional art, elegant, minimalist",
  "style_cyberpunk": ", cyberpunk style, neon lights, futuristic, sci-fi, hi-tech, dark atmosphere, purple and blue tones, volumetric lighting"
};

export const BRUSH_COLOR = "rgba(124, 58, 237, 0.5)"; // Purple-600 with 50% opacity
export const BRUSH_COLOR_HEX = "#7c3aed";

export const MAX_IMAGE_SIZE_MB = 4;
export const ALLOWED_FILE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];