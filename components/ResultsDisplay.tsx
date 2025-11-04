import React from 'react';
import { OMRResult } from '../types';

interface ResultsDisplayProps {
  results: OMRResult[];
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ results }) => {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Student ID
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Filename
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Score
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Correct
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Incorrect
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Details
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {results.map((result, index) => (
            <tr key={index}>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                {result.studentId}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {result.filename}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                {result.error ? (
                  <span className="text-red-600 font-bold">Error</span>
                ) : (
                  <span className="font-bold text-lg">{result.score}</span>
                )} / {result.totalQuestions}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm">
                {result.error ? (
                  <span className="text-red-600">N/A</span>
                ) : (
                  <span className="text-green-600">{result.correctAnswers}</span>
                )}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm">
                {result.error ? (
                  <span className="text-red-600">N/A</span>
                ) : (
                  <span className="text-red-600">{result.incorrectAnswers}</span>
                )}
              </td>
              <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                {result.error ? (
                  <span className="text-red-600">{result.error}</span>
                ) : (
                  result.parsedAnswers.map(ans => `Q${ans.question}:${ans.answer}`).join(', ')
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ResultsDisplay;