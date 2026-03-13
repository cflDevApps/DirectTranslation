import { Injectable } from '@angular/core';
import { GoogleGenAI } from "@google/genai";

@Injectable({
  providedIn: 'root'
})
export class TranslationService {
  private ai: GoogleGenAI | null = null;

  constructor() {
    // GEMINI_API_KEY is injected by the platform
    if (typeof GEMINI_API_KEY !== 'undefined') {
      this.ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    }
  }

  async translate(text: string, from: string, to: string): Promise<string> {
    if (!this.ai) {
      throw new Error('Gemini API key not configured');
    }

    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Translate the following text from ${from} to ${to}. Only return the translation, nothing else.\n\nText: ${text}`,
        config: {
          temperature: 0.1,
        }
      });

      return response.text || '';
    } catch (error) {
      console.error('Translation error:', error);
      return '[Translation Error]';
    }
  }

  async transcribeAndTranslate(audioBase64: string, from: string, to: string): Promise<{ original: string, translated: string }> {
    if (!this.ai) {
      throw new Error('Gemini API key not configured');
    }

    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            inlineData: {
              mimeType: "audio/webm",
              data: audioBase64
            }
          },
          {
            text: `Transcribe this audio from ${from} and translate it to ${to}. 
            Return a JSON object with two fields: "original" (the transcription in ${from}) and "translated" (the translation in ${to}).
            Only return the JSON, no markdown formatting.`
          }
        ],
        config: {
          temperature: 0.1,
          responseMimeType: "application/json"
        }
      });

      const result = JSON.parse(response.text || '{}');
      return {
        original: result.original || '',
        translated: result.translated || ''
      };
    } catch (error) {
      console.error('Transcribe and translate error:', error);
      return { original: '', translated: '[Error]' };
    }
  }
}
