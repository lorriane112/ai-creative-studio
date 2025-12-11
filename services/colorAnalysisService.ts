// services/colorAnalysisService.ts
import ColorThief from 'colorthief/dist/color-thief.mjs';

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

const colorThief = new ColorThief();

function rgbToHex(r: number, g: number, b: number): string {
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
}

function loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Failed to load image for color analysis."));
        img.src = URL.createObjectURL(file);
    });
}

function getColorDetails(rgbColors: [number, number, number][]): { name: string, mood: string, recommendation: string } {
    let dominantMood = "Neutral";
    let recommendation = "Consider these colors for a harmonious design.";
    let colorNames: string[] = [];

    rgbColors.forEach(rgb => {
        const [r, g, b] = rgb;
        if (r > 180 && g < 150 && b < 150) colorNames.push("Reddish");
        else if (g > 180 && r < 150 && b < 150) colorNames.push("Greenish");
        else if (b > 180 && r < 150 && g < 150) colorNames.push("Blueish");
        else if (r > 200 && g > 180 && b < 100) colorNames.push("Orangeish");
        else if (r > 180 && g < 100 && b > 180) colorNames.push("Purplish");
        else if (r > 180 && g > 180 && b > 180) colorNames.push("Light");
        else if (r < 70 && g < 70 && b < 70) colorNames.push("Dark");
        else colorNames.push("Mixed");
    });
    
    if (colorNames.includes("Reddish") || colorNames.includes("Orangeish")) {
        dominantMood = "Energetic & Warm";
        recommendation = "Use warm tones for impactful accents. Complement with cool or neutral colors to balance vibrancy.";
    } else if (colorNames.includes("Blueish") || colorNames.includes("Greenish")) {
        dominantMood = "Calm & Cool";
        recommendation = "Embrace cool tones for a soothing and professional feel. Add bright accents for visual interest.";
    } else if (colorNames.includes("Light")) {
        dominantMood = "Bright & Minimalist";
        recommendation = "Leverage light hues for a clean, open aesthetic. Introduce subtle darker shades for depth.";
    } else if (colorNames.includes("Dark")) {
        dominantMood = "Mysterious & Elegant";
        recommendation = "Utilize dark colors for sophistication. Pair with contrasting lighter or vibrant colors for dramatic effect.";
    } else if (colorNames.includes("Purplish")) {
        dominantMood = "Creative & Royal";
        recommendation = "Purple tones suggest creativity and luxury. Pair with golds or silvers for an opulent look, or use with pastels for whimsy.";
    }

    const simplifiedNames = colorNames.length > 0 ? Array.from(new Set(colorNames)).join(", ") : "Various";
    return { name: simplifiedNames, mood: dominantMood, recommendation };
}

export async function analyzeImageColors(imageFile: File): Promise<ColorAnalysisReport> {
    try {
        const img = await loadImage(imageFile);
        let dominantRgb: [number, number, number];
        try {
            dominantRgb = colorThief.getColor(img);
        } catch {
            dominantRgb = [0, 0, 0];
        }
        
        const dominantColor: ColorInfo = {
            rgb: dominantRgb,
            hex: rgbToHex(dominantRgb[0], dominantRgb[1], dominantRgb[2]),
            name: getColorDetails([dominantRgb]).name
        };

        let paletteRgb: [number, number, number][];
        try {
            paletteRgb = colorThief.getPalette(img, 8);
        } catch {
            paletteRgb = [[0, 0, 0], [255, 255, 255]];
        }

        const palette: ColorInfo[] = paletteRgb.map(rgb => ({
            rgb: rgb,
            hex: rgbToHex(rgb[0], rgb[1], rgb[2]),
        }));

        const { mood, recommendation } = getColorDetails([dominantRgb, ...paletteRgb]);

        return {
            dominantColors: [dominantColor],
            palette: palette,
            mood,
            recommendation
        };
    } catch (error) {
        throw error;
    }
}
