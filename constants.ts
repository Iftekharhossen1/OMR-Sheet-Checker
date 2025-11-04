import { Type } from "@google/genai";

export const GEMINI_FLASH_IMAGE_MODEL = 'gemini-2.5-flash-image';

export const OMR_PROMPT_SYSTEM_INSTRUCTION = `You are an OMR sheet reader. Your task is to accurately identify the selected option for each question based on the provided image of an OMR sheet. Respond with a JSON array of objects, where each object represents a question and its identified answer. If no answer is clearly marked for a question, omit that question from the response. If multiple answers are marked for a single question, identify the most prominently marked one. Only provide the JSON.`;

export const OMR_RESPONSE_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      question: {
        type: Type.NUMBER,
        description: 'The question number, starting from 1.',
      },
      answer: {
        type: Type.STRING,
        description: 'The identified answer option (e.g., A, B, C, D).',
      },
    },
    required: ['question', 'answer'],
  },
};

export const OMR_DEFAULT_OPTIONS = ['A', 'B', 'C', 'D'];
export const MAX_FILE_SIZE_MB = 100; // 100 MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];
export const CONCURRENCY_LIMIT = 5; // Number of OMR sheets to process concurrently