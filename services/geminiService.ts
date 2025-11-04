import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { OMR_RESPONSE_SCHEMA } from '../constants';
import { ParsedStudentAnswer } from '../types';

export const processOmrSheet = async (
  base64Image: string,
  prompt: string,
  systemInstruction: string,
  modelName: string,
): Promise<ParsedStudentAnswer[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is not set. Please set it in your environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const mimeTypeMatch = base64Image.match(/^data:(image\/[a-zA-Z0-9\-\.]+);base64,/);
  const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/jpeg'; // Default to jpeg if not found

  const imagePart = {
    inlineData: {
      mimeType: mimeType, // Use extracted MIME type
      data: base64Image.split(',')[1], // Remove the "data:image/jpeg;base64," prefix
    },
  };

  const textPart = {
    text: prompt,
  };

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: modelName,
      contents: { parts: [imagePart, textPart] },
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: OMR_RESPONSE_SCHEMA,
        temperature: 0, // Aim for deterministic output
      },
    });

    let jsonStr = response.text.trim();
    // Gemini sometimes returns markdown code block for JSON. Remove it.
    if (jsonStr.startsWith('```json')) {
      jsonStr = jsonStr.substring(7, jsonStr.lastIndexOf('```')).trim();
    }
    
    const parsedAnswers: ParsedStudentAnswer[] = JSON.parse(jsonStr);
    return parsedAnswers;
  } catch (error: any) {
    console.error('Error calling Gemini API:', error);
    // Attempt to extract a more user-friendly error message
    let errorMessage = 'Failed to process OMR sheet with Gemini API.';
    if (error.message) {
      errorMessage += ` Details: ${error.message}`;
    } else if (error.response?.data?.error?.message) {
      errorMessage += ` API Error: ${error.response.data.error.message}`;
    }
    throw new Error(errorMessage);
  }
};