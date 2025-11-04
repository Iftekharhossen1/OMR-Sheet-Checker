import React, { useState, useCallback, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { OMRConfig, AnswerKey, StudentOMRFile, OMRResult, ParsedStudentAnswer } from './types';
import { GEMINI_FLASH_IMAGE_MODEL, OMR_PROMPT_SYSTEM_INSTRUCTION, MAX_FILE_SIZE_MB, ALLOWED_IMAGE_TYPES, OMR_DEFAULT_OPTIONS, CONCURRENCY_LIMIT } from './constants';
import * as geminiService from './services/geminiService';

import Button from './components/Button';
import LoadingSpinner from './components/LoadingSpinner';
import OMRConfigurator from './components/OMRConfigurator';
import AnswerKeyInput from './components/AnswerKeyInput';
import StudentSheetUploader from './components/StudentSheetUploader';
import ResultsDisplay from './components/ResultsDisplay';

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

const downloadExcel = (data: OMRResult[], filename: string) => {
  const wsData = [
    ['Student ID', 'Filename', 'Score', 'Total Questions', 'Correct Answers', 'Incorrect Answers', ...Array.from({length: data[0]?.totalQuestions || 0}, (_, i) => `Q${i + 1} Answer`)]
  ];

  data.forEach(result => {
    // If there was an error processing, display it in the Excel
    if (result.error) {
      wsData.push([
        result.studentId,
        result.filename,
        'Error',
        'N/A',
        'N/A',
        'N/A',
        result.error // Put error message in the first question answer column
      ]);
      return;
    }

    const questionAnswers = Array.from({length: result.totalQuestions}, (_, i) => {
      const parsed = result.parsedAnswers.find(pa => pa.question === i + 1);
      return parsed ? parsed.answer : 'N/A';
    });
    // Fix: Convert numerical values to strings to resolve type 'number' is not assignable to type 'string' errors
    wsData.push([
      result.studentId,
      result.filename,
      String(result.score),
      String(result.totalQuestions),
      String(result.correctAnswers),
      String(result.incorrectAnswers),
      ...questionAnswers
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(wsData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'OMR Results');
  // Fix: Correct the function call from XLSX.utils.writeFile to XLSX.writeFile
  XLSX.writeFile(wb, `${filename}.xlsx`);
};


const App: React.FC = () => {
  const [omrConfig, setOmrConfig] = useState<OMRConfig>({
    numberOfQuestions: 10,
    optionsPerQuestion: OMR_DEFAULT_OPTIONS.length,
    optionLabels: OMR_DEFAULT_OPTIONS,
  });
  const [answerKey, setAnswerKey] = useState<AnswerKey>({});
  const [studentOmrFiles, setStudentOmrFiles] = useState<StudentOMRFile[]>([]);
  const [processingResults, setProcessingResults] = useState<OMRResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize answer key with empty values when number of questions changes
  useEffect(() => {
    setAnswerKey(prevAnswerKey => {
      const newAnswerKey: AnswerKey = {};
      for (let i = 1; i <= omrConfig.numberOfQuestions; i++) {
        // Carry over existing answer if available, otherwise default to empty string
        newAnswerKey[i] = String(prevAnswerKey[i] ?? '');
      }
      return newAnswerKey;
    });
  }, [omrConfig.numberOfQuestions]);

  const handleConfigChange = useCallback((newConfig: OMRConfig) => {
    setOmrConfig(newConfig);
  }, []);

  const handleAnswerKeyChange = useCallback((questionNum: number, answer: string) => {
    setAnswerKey(prev => ({
      ...prev,
      [questionNum]: answer,
    }));
  }, []);

  const handleStudentFilesUpload = useCallback(async (files: File[]) => {
    setError(null);
    const newStudentFiles: StudentOMRFile[] = [];
    for (const file of files) {
      if (file.size / (1024 * 1024) > MAX_FILE_SIZE_MB) {
        setError(`File ${file.name} exceeds the maximum size of ${MAX_FILE_SIZE_MB}MB.`);
        return;
      }
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setError(`File ${file.name} has an unsupported format. Only JPEG and PNG are allowed.`);
        return;
      }
      try {
        const base64 = await fileToBase64(file);
        newStudentFiles.push({
          id: file.name, // Using filename as a default ID
          file: file,
          base64: base64,
        });
      } catch (e: any) {
        console.error("Error converting file to base64:", e);
        setError(`Failed to read file ${file.name}: ${e.message || 'Unknown error'}`);
      }
    }
    setStudentOmrFiles(prev => [...prev, ...newStudentFiles]);
  }, []);

  const handleRemoveStudentFile = useCallback((filename: string) => {
    setStudentOmrFiles(prev => prev.filter(f => f.file.name !== filename));
  }, []);

  const handleProcessOMR = useCallback(async () => {
    if (Object.keys(answerKey).length === 0 || Object.values(answerKey).some(ans => ans === '')) {
      setError('Please ensure the answer key is fully set before processing.');
      return;
    }
    if (studentOmrFiles.length === 0) {
      setError('Please upload student OMR sheets before processing.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setProcessingResults([]);

    const allResults: OMRResult[] = [];
    const filesToProcess = [...studentOmrFiles]; // Create a mutable copy

    while (filesToProcess.length > 0) {
      const batch = filesToProcess.splice(0, CONCURRENCY_LIMIT); // Take a batch
      const promises = batch.map(async (studentFile) => {
        try {
          const prompt = `Please identify the selected option for each of the ${omrConfig.numberOfQuestions} questions on this OMR sheet. Each question has options ${omrConfig.optionLabels.join(', ')}. If a question has multiple options marked, select the most prominently marked one. If no option is clearly marked for a question, omit that question from the response. Return the results as a JSON array.`;

          const parsedAnswers: ParsedStudentAnswer[] = await geminiService.processOmrSheet(
            studentFile.base64,
            prompt,
            OMR_PROMPT_SYSTEM_INSTRUCTION,
            GEMINI_FLASH_IMAGE_MODEL,
          );

          let correctCount = 0;
          const validParsedAnswers: ParsedStudentAnswer[] = [];

          for (let i = 1; i <= omrConfig.numberOfQuestions; i++) {
            const studentAns = parsedAnswers.find(pa => pa.question === i);
            if (studentAns) {
              validParsedAnswers.push(studentAns);
              if (answerKey[i] && answerKey[i] === studentAns.answer) {
                correctCount++;
              }
            }
          }

          return {
            studentId: studentFile.id.split('.')[0],
            filename: studentFile.file.name,
            parsedAnswers: validParsedAnswers,
            score: correctCount,
            totalQuestions: omrConfig.numberOfQuestions,
            correctAnswers: correctCount,
            incorrectAnswers: omrConfig.numberOfQuestions - correctCount,
          } as OMRResult;
        } catch (e: any) {
          console.error(`Error processing ${studentFile.file.name}:`, e);
          return {
            studentId: studentFile.id.split('.')[0],
            filename: studentFile.file.name,
            parsedAnswers: [],
            score: 0,
            totalQuestions: omrConfig.numberOfQuestions,
            correctAnswers: 0,
            incorrectAnswers: omrConfig.numberOfQuestions,
            error: `Failed to process: ${e.message || 'Unknown error. Check image quality or API key.'}`,
          } as OMRResult;
        }
      });

      const batchResults = await Promise.allSettled(promises);

      batchResults.forEach(result => {
        if (result.status === 'fulfilled') {
          allResults.push(result.value);
        } else {
          // This should ideally not be hit if the inner try-catch handles all rejections
          // and converts them into fulfilled promises with an 'error' field in OMRResult.
          console.error("Unexpected promise rejection during batch processing:", result.reason);
        }
      });
    }

    setProcessingResults(allResults);
    setIsLoading(false);
  }, [studentOmrFiles, omrConfig, answerKey]);

  const handleDownloadResults = useCallback(() => {
    if (processingResults.length > 0) {
      downloadExcel(processingResults, 'OMR_Results');
    } else {
      setError('No results to download.');
    }
  }, [processingResults]);

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <h1 className="text-3xl font-bold text-center text-gray-800 mb-8 sm:mb-10">OMR Sheet Checker</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6" role="alert">
          <strong className="font-bold">Error! </strong>
          <span className="block sm:inline">{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* Step 1: OMR Configuration */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">1. Configure OMR Sheet</h2>
          <OMRConfigurator config={omrConfig} onConfigChange={handleConfigChange} />
        </div>

        {/* Step 2: Define Answer Key */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">2. Define Answer Key</h2>
          <AnswerKeyInput
            numberOfQuestions={omrConfig.numberOfQuestions}
            optionLabels={omrConfig.optionLabels}
            answerKey={answerKey}
            onAnswerChange={handleAnswerKeyChange}
          />
        </div>

        {/* Step 3: Upload Student OMR Sheets */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">3. Upload Student Sheets</h2>
          <StudentSheetUploader
            studentOmrFiles={studentOmrFiles}
            onFilesUpload={handleStudentFilesUpload}
            onRemoveFile={handleRemoveStudentFile}
            maxFileSizeMB={MAX_FILE_SIZE_MB}
            allowedImageTypes={ALLOWED_IMAGE_TYPES}
          />

          {processingResults.length > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-200">
              <h3 className="text-md font-semibold text-gray-700 mb-3">Student Scores Summary:</h3>
              <ul className="space-y-1 text-sm text-gray-800">
                {processingResults.map(result => (
                  <li key={result.studentId} className="flex justify-between items-center bg-gray-50 p-2 rounded-md">
                    <span>{result.studentId}</span>
                    {result.error ? (
                      <span className="font-medium text-red-600">Error: {result.error.substring(0, 30)}...</span>
                    ) : (
                      <span className="font-medium text-indigo-700">{result.score} / {result.totalQuestions}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="sticky bottom-0 z-10 bg-white p-4 border-t border-gray-200 shadow-lg flex justify-center gap-4 flex-wrap">
        <Button onClick={handleProcessOMR} disabled={isLoading || studentOmrFiles.length === 0 || Object.values(answerKey).some(ans => ans === '')}>
          {isLoading ? 'Processing...' : 'Process OMR Sheets'}
        </Button>
        {isLoading && <LoadingSpinner />}
        <Button onClick={handleDownloadResults} disabled={processingResults.length === 0 || isLoading} variant="secondary">
          Download Results (Excel)
        </Button>
      </div>

      {/* Step 4: Review Results */}
      {processingResults.length > 0 && (
        <div className="mt-10 bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">4. Review Results</h2>
          <ResultsDisplay results={processingResults} />
        </div>
      )}
    </div>
  );
};

export default App;