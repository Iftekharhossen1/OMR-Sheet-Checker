import React, { useCallback } from 'react';
import { OMRConfig } from '../types';
import { OMR_DEFAULT_OPTIONS } from '../constants';

interface OMRConfiguratorProps {
  config: OMRConfig;
  onConfigChange: (newConfig: OMRConfig) => void;
}

const OMRConfigurator: React.FC<OMRConfiguratorProps> = ({ config, onConfigChange }) => {
  const handleNumQuestionsChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value) && value >= 1 && value <= 100) { // Limit to 1-100 questions
      onConfigChange({ ...config, numberOfQuestions: value });
    } else if (e.target.value === '') {
      onConfigChange({ ...config, numberOfQuestions: 0 }); // Allow temporary empty input
    }
  }, [config, onConfigChange]);

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="numQuestions" className="block text-sm font-medium text-gray-700 mb-1">
          Number of Questions
        </label>
        <input
          type="number"
          id="numQuestions"
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          value={config.numberOfQuestions === 0 ? '' : config.numberOfQuestions}
          onChange={handleNumQuestionsChange}
          min="1"
          max="100"
          placeholder="e.g., 10"
        />
        <p className="mt-2 text-sm text-gray-500">
          Set the total number of questions on your OMR sheet (1-100).
        </p>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Options per Question
        </label>
        <p className="text-gray-900 font-semibold">{OMR_DEFAULT_OPTIONS.length} ({OMR_DEFAULT_OPTIONS.join(', ')})</p>
        <p className="mt-2 text-sm text-gray-500">
          Currently fixed options (A, B, C, D) for simplicity.
        </p>
      </div>
    </div>
  );
};

export default OMRConfigurator;