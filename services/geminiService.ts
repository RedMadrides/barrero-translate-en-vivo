
import { GoogleGenAI, Modality, Type } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

// Audio Utilities
export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Performs translation for typed text.
 */
export async function translateText(
  text: string,
  fromLang: string,
  toLang: string,
  tone: string = 'neutral'
): Promise<{ original: string; translated: string }> {
  const ai = getAI();
  const toneInstruction = tone === 'neutral' 
    ? '' 
    : ` Use a ${tone} tone for the translation.`;

  const prompt = `Act as a high-precision simultaneous translator. 
  1. Translate the following text from ${fromLang} into ${toLang} naturally.${toneInstruction}
  Text: "${text}"
  Return the result in JSON format with "originalText" and "translatedText" keys.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          originalText: { type: Type.STRING },
          translatedText: { type: Type.STRING }
        },
        required: ['originalText', 'translatedText']
      }
    }
  });

  const data = JSON.parse(response.text || '{}');
  return {
    original: data.originalText || text,
    translated: data.translatedText || "..."
  };
}

/**
 * Performs ASR and Translation in a single step using Gemini-3-flash-preview.
 */
export async function translateAudio(
  audioBase64: string,
  fromLang: string,
  toLang: string,
  mimeType: string,
  tone: string = 'neutral'
): Promise<{ original: string; translated: string }> {
  const ai = getAI();
  const toneInstruction = tone === 'neutral' 
    ? '' 
    : ` Use a ${tone} tone for the translation.`;

  const prompt = `Act as a high-precision simultaneous translator. 
  1. Listen to the provided audio in ${fromLang}.
  2. Transcribe it exactly.
  3. Translate it into ${toLang} naturally.${toneInstruction}
  Return the result in JSON format with "originalText" and "translatedText" keys.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { inlineData: { mimeType, data: audioBase64 } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          originalText: { type: Type.STRING },
          translatedText: { type: Type.STRING }
        },
        required: ['originalText', 'translatedText']
      }
    }
  });

  const data = JSON.parse(response.text || '{}');
  return {
    original: data.originalText || "...",
    translated: data.translatedText || "..."
  };
}

/**
 * Generates speech for the translated text.
 */
export async function generateSpeech(
  text: string,
  voiceName: string
): Promise<string> {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio returned from Gemini TTS");
  return base64Audio;
}
