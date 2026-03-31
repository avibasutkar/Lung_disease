

import { GoogleGenAI } from "@google/genai";

// FIX: Per coding guidelines, API key must be from process.env.API_KEY and is assumed to be set.
// The fallback and warning are removed.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export const generateGroundedText = async (prompt: string) => {
    try {
        const response = await ai.models.generateContent({
           model: "gemini-2.5-flash",
           contents: prompt,
           config: {
             tools: [{googleSearch: {}}],
           },
        });
        return {
          text: response.text,
          metadata: response.candidates?.[0]?.groundingMetadata,
        };
    } catch (error) {
        console.error("Error generating grounded text:", error);
        return { text: "Could not fetch information. Please try again.", metadata: null };
    }
};

export const getQuickResponse = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      // FIX: Use recommended model name for flash lite.
      model: 'gemini-flash-lite-latest',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error with low-latency model:", error);
    return "Sorry, I can't provide a quick response right now.";
  }
};