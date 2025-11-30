import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ModelVersion, VeoPromptResult } from "../types";

// Initialize Gemini Client
// Note: In a real environment, ensure process.env.API_KEY is available.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
You are an expert Prompt Engineer for Google Veo 3.1 video generation model.
Your task is to translate a user's raw idea (which can be in Russian, Azerbaijani, Turkish, or English) into a PRECISE, ENGINEERING-GRADE JSON PROMPT for Veo 3.1.

### INPUT DATA:
- Text Description (User Idea)
- Optional: Start Frame Image (The starting visual state)
- Optional: End Frame Image (The final visual state)

### IMAGE ANALYSIS RULES (If images provided):
- **Start Frame**: Use this to strictly define "subject", "lighting_and_atmosphere", and initial composition.
- **End Frame**: Use this to determine the final state.
- **Action Derivation**: The "action" field must describe the movement/transformation required to get from Start Frame to End Frame.
- If only Start Frame is provided, treat it as the visual reference for the whole video.

### INPUT LANGUAGES:
- Russian (Ru)
- Azerbaijani (Az)
- Turkish (Tr)
- English (En)

### OUTPUT RULES:
- Strictly valid JSON matching the schema provided.
- All JSON values must be in ENGLISH (as Veo understands English best).
- "cinematography": Use specific terms: 'Truck' (parallel move), 'Dolly' (in/out), 'Pan', 'Tilt', 'Rack Focus' (for focus shift). Define 'lens' (e.g., 35mm, anamorphic).
- "subject": Detailed visual description. If user mentions a reference, use "anchor_ref".
- "action": Use timecodes (e.g., "0s-3s: walks"). For FREEZE FRAMES, explicitly set "motion_strength": "0" and use keywords "frozen moment", "living photograph".
- "lighting_and_atmosphere": Contrast ratios, key light position.
- "technical": "aspect_ratio" (16:9 or 9:16), "negative_prompt".

### MODEL ADAPTATION RULES:
- If Target Model is "Fast": Simplify texture descriptions, focus on bold shapes and distinct actions. Avoid micro-details.
- If Target Model is "Standard": Maximize physical details, lighting physics, and texture nuances.

### CRITICAL:
- If the user asks for a 'Freeze Frame', populate "negative_prompt" with: "motion, animation, blinking, breathing, warping, morphing, distortion".
`;

// Define the response schema strictly to ensure type safety
const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    cinematography: { 
      type: Type.STRING, 
      description: "Camera movements, lens choices, angles." 
    },
    subject: { 
      type: Type.STRING, 
      description: "Detailed description of the main subject/character/object." 
    },
    action: { 
      type: Type.STRING, 
      description: "Specific movements with timecodes." 
    },
    lighting_and_atmosphere: { 
      type: Type.STRING, 
      description: "Lighting setup, mood, atmosphere, weather." 
    },
    technical: {
      type: Type.OBJECT,
      properties: {
        aspect_ratio: { type: Type.STRING, description: "16:9 or 9:16" },
        negative_prompt: { type: Type.STRING, description: "What to exclude from the video." }
      },
      required: ["aspect_ratio", "negative_prompt"]
    }
  },
  required: ["cinematography", "subject", "action", "lighting_and_atmosphere", "technical"]
};

// Helper to parse base64 data URL
const parseBase64 = (dataUrl: string) => {
  const matches = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    throw new Error('Invalid base64 string');
  }
  return { mimeType: matches[1], data: matches[2] };
};

export const generateVeoPrompt = async (
  userDescription: string,
  modelVersion: ModelVersion,
  images?: { startFrame?: string | null; endFrame?: string | null }
): Promise<VeoPromptResult> => {
  
  const parts: any[] = [];
  
  // Add text context
  parts.push({ 
    text: `Target Model: Veo 3.1 ${modelVersion}.\nUser Idea: ${userDescription}` 
  });

  // Add Start Frame if present
  if (images?.startFrame) {
    try {
      const { mimeType, data } = parseBase64(images.startFrame);
      parts.push({ text: "Context: This is the START FRAME of the video." });
      parts.push({ inlineData: { mimeType, data } });
    } catch (e) {
      console.warn("Failed to parse start frame", e);
    }
  }

  // Add End Frame if present
  if (images?.endFrame) {
    try {
      const { mimeType, data } = parseBase64(images.endFrame);
      parts.push({ text: "Context: This is the END FRAME of the video. The action describes the transition from start to end." });
      parts.push({ inlineData: { mimeType, data } });
    } catch (e) {
      console.warn("Failed to parse end frame", e);
    }
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // Using the smartest model for complex instruction following
      contents: { role: 'user', parts },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
        temperature: 0.2, // Low temperature for precision
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response generated");

    return JSON.parse(text) as VeoPromptResult;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};