import { useCallback } from "react";
import { useDropzone } from "react-dropzone";

interface DragDropZoneProps {
  onFilesAdded: (files: File[]) => void;
  maxFiles?: number;
  maxFileSize?: number; // in bytes
  currentFileCount?: number;
}

export function DragDropZone({ 
  onFilesAdded, 
  maxFiles = 10, 
  maxFileSize = 10 * 1024 * 1024, // 10MB default
  currentFileCount = 0 
}: DragDropZoneProps) {

  const remainingFiles = Math.max(0, maxFiles - currentFileCount);

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    // Show detailed feedback for rejected files
    if (rejectedFiles.length > 0) {
      rejectedFiles.forEach(rejection => {
        const { file, errors } = rejection;
        errors.forEach((error: any) => {
          let message = `${file.name}: `;
          switch (error.code) {
            case 'file-too-large':
              message += `File size (${formatFileSize(file.size)}) exceeds ${formatFileSize(maxFileSize)} limit`;
              break;
            case 'file-invalid-type':
              message += 'Invalid file type. Only JPEG, PNG, and WebP images are supported';
              break;
            case 'too-many-files':
              message += `Too many files selected. Maximum ${maxFiles} files allowed`;
              break;
            default:
              message += error.message;
          }
          console.warn(message);
        });
      });
    }

    if (acceptedFiles.length > 0) {
      onFilesAdded(acceptedFiles);
    }
  }, [onFilesAdded, maxFileSize, maxFiles]);

  const { getRootProps, getInputProps, isDragActive, open, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
    },
    maxFiles: remainingFiles,
    maxSize: maxFileSize,
    noClick: true, // Disable default click behavior so we can handle it manually
  });

  // Helper function to format file sizes
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleChooseFiles = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    open(); // Programmatically open the file dialog
  }, [open]);

  const getDragStateClass = () => {
    if (isDragReject) return 'border-red-500 bg-red-50 dark:bg-red-950/20';
    if (isDragActive) return 'border-primary bg-primary/5 cursor-copy';
    return 'border-border hover:border-primary hover:bg-accent/50 cursor-pointer';
  };

  const getDragIcon = () => {
    if (isDragReject) return 'fa-exclamation-triangle text-red-500';
    if (isDragActive) return 'fa-download text-primary';
    return 'fa-cloud-upload-alt text-primary';
  };

  const getDragMessage = () => {
    if (isDragReject) return 'Invalid files detected';
    if (isDragActive) return 'Drop images here';
    return remainingFiles === 0 ? 'Maximum files reached' : 'Drag & drop images here';
  };

  const getSubMessage = () => {
    if (isDragReject) return 'Only JPEG, PNG, WebP files under 10MB are supported';
    if (isDragActive) return 'Release to upload your images';
    if (remainingFiles === 0) return `You've reached the ${maxFiles} file limit. Remove some files to add more.`;
    return `JPEG, PNG, WebP supported • or click button below to browse`;
  };

  const isDisabled = remainingFiles === 0;

  return (
    <div
      {...getRootProps()}
      className={`
        border-2 border-dashed rounded-lg p-12 text-center transition-all duration-200
        ${getDragStateClass()}
        ${isDisabled ? 'opacity-60' : ''}
      `}
      data-testid="drag-drop-zone"
    >
      <input {...getInputProps()} data-testid="file-input" disabled={isDisabled} />
      <div className="space-y-4">
        <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
          isDragReject ? 'bg-red-100 dark:bg-red-950/30' : 'bg-primary/10'
        }`}>
          <i className={`fas ${getDragIcon()} text-2xl`}></i>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {getDragMessage()}
          </h3>
          <p className="text-muted-foreground mb-4">
            {getSubMessage()}
          </p>
          <button 
            type="button"
            onClick={handleChooseFiles}
            disabled={isDisabled}
            className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary"
            data-testid="button-choose-files"
          >
            <i className="fas fa-folder-open mr-2"></i>
            Choose Files
          </button>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Supports: .jpg, .jpeg, .png, .webp • Maximum {maxFiles} files • Up to {formatFileSize(maxFileSize)} each
          </p>
          {currentFileCount > 0 && (
            <p className="text-xs text-primary font-medium">
              {currentFileCount} of {maxFiles} files uploaded • {remainingFiles} slots remaining
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
