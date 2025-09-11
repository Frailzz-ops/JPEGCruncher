import { useCallback } from "react";
import { useDropzone } from "react-dropzone";

interface DragDropZoneProps {
  onFilesAdded: (files: File[]) => void;
}

export function DragDropZone({ onFilesAdded }: DragDropZoneProps) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    onFilesAdded(acceptedFiles);
  }, [onFilesAdded]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
    },
    maxFiles: 10,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  return (
    <div
      {...getRootProps()}
      className={`
        border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors
        ${isDragActive 
          ? 'border-primary bg-primary/5' 
          : 'border-border hover:border-primary hover:bg-accent/50'
        }
      `}
      data-testid="drag-drop-zone"
    >
      <input {...getInputProps()} data-testid="file-input" />
      <div className="space-y-4">
        <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
          <i className="fas fa-cloud-upload-alt text-primary text-2xl"></i>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {isDragActive ? 'Drop images here' : 'Drop images here'}
          </h3>
          <p className="text-muted-foreground mb-4">JPEG, PNG, WebP supported • or click to browse</p>
          <button 
            type="button"
            className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors"
            data-testid="button-choose-files"
          >
            Choose Files
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Supports: .jpg, .jpeg, .png, .webp • Maximum 10 files • Up to 10MB each
        </p>
      </div>
    </div>
  );
}
