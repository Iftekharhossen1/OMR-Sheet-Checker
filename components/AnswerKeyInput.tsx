import React, { useCallback } from 'react';
import { AnswerKey } from '../types';

interface AnswerKeyInputProps {
  numberOfQuestions: number;
  optionLabels: string[];
  answerKey: AnswerKey;
  onAnswerChange: (questionNum: number, answer: string) => void;
}

const AnswerKeyInput: React.FC<AnswerKeyInputProps> = ({
  numberOfQuestions,
  optionLabels,
  answerKey,
  onAnswerChange,
}) => {
  const handleOptionChange = useCallback((
    questionNum: number,
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    onAnswerChange(questionNum, e.target.value);
  }, [onAnswerChange]);

  const questions = Array.from({ length: numberOfQuestions }, (_, i) => i + 1);

  return (
    <div className="max-h-64 overflow-y-auto pr-2 space-y-2">
      {numberOfQuestions === 0 ? (
        <p className="text-gray-500">Please set the number of questions first.</p>
      ) : (
        questions.map((qNum) => (
          <div key={qNum} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
            <label htmlFor={`q${qNum}`} className="text-sm font-medium text-gray-700 sm:w-auto sm:flex-shrink-0">
              Question {qNum}:
            </label>
            <select
              id={`q${qNum}`}
              className="flex-grow border border-gray-300 rounded-md shadow-sm p-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-11 text-base sm:text-sm"
              value={answerKey[qNum] || ''}
              onChange={(e) => handleOptionChange(qNum, e)}
            >
              <option value="" disabled>Select Answer</option>
              {optionLabels.map((label) => (
                <option key={label} value={label}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        ))
      )}
    </div>
  );
};

export default AnswerKeyInput;