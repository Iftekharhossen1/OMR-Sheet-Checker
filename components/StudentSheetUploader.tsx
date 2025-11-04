import React, { useCallback, useRef } from 'react';
import { StudentOMRFile } from '../types';
import Button from './Button';

interface StudentSheetUploaderProps {
  studentOmrFiles: StudentOMRFile[];
  onFilesUpload: (files: File[]) => void;
  onRemoveFile: (filename: string) => void;
  maxFileSizeMB: number;
  allowedImageTypes: string[];
}

const StudentSheetUploader: React.FC<StudentSheetUploaderProps> = ({
  studentOmrFiles,
  onFilesUpload,
  onRemoveFile,
  maxFileSizeMB,
  allowedImageTypes,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      onFilesUpload(filesArray);
      // Clear the input to allow uploading the same file again if needed
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [onFilesUpload]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="file-upload" className="sr-only">Upload OMR Sheets</label>
        <input
          id="file-upload"
          name="file-upload"
          type="file"
          accept={allowedImageTypes.join(',')}
          multiple
          onChange={handleFileChange}
          ref={fileInputRef}
          className="block w-full text-sm text-gray-500
            file:mr-4 file:py-2 file:px-4
            file:rounded-md file:border-0
            file:text-sm file:font-semibold
            file:bg-indigo-50 file:text-indigo-700
            hover:file:bg-indigo-100"
        />
        <p className="mt-2 text-sm text-gray-500">
          Upload student OMR sheets (JPEG or PNG, max {maxFileSizeMB}MB each).
        </p>
      </div>

      {studentOmrFiles.length > 0 && (
        <div className="mt-4 border-t border-gray-200 pt-4 max-h-48 overflow-y-auto pr-2">
          <h3 className="text-md font-semibold text-gray-700 mb-3">Uploaded Sheets:</h3>
          <ul className="space-y-2">
            {studentOmrFiles.map((studentFile) => (
              <li key={studentFile.file.name} className="flex items-center justify-between bg-gray-50 p-2 rounded-md border border-gray-200">
                <div className="flex items-center gap-3">
                  <img src={studentFile.base64} alt={studentFile.file.name} className="h-8 w-8 object-cover rounded" />
                  <span className="text-sm text-gray-800 truncate">{studentFile.file.name}</span>
                  <span className="text-xs text-gray-500">({formatFileSize(studentFile.file.size)})</span>
                </div>
                <Button
                  onClick={() => onRemoveFile(studentFile.file.name)}
                  variant="danger"
                  className="px-3 py-1 text-xs"
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default StudentSheetUploader;