import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function translateToGujarati(text: string): Promise<{ translatedText: string, detectedLanguage: string }> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Translate the following text into natural-sounding Gujarati. 
      Preserve the meaning, context, and tone of the original text. Avoid literal word-for-word translation where a more natural idiomatic expression exists in Gujarati.
      
      Detect the source language. 
      Provide the response in JSON format with two keys: "translatedText" and "detectedLanguage".
      The "translatedText" should be in Gujarati script.
      The "detectedLanguage" should be the full name of the language detected (e.g., "English", "Hindi", "French").
      
      Text to translate: "${text}"`,
      config: {
        responseMimeType: "application/json",
      }
    });

    const result = JSON.parse(response.text || "{}");
    return {
      translatedText: result.translatedText || "",
      detectedLanguage: result.detectedLanguage || "Unknown",
    };
  } catch (error) {
    console.error("Translation error:", error);
    throw new Error("Failed to translate text. Please check your connection and try again.");
  }
}
