import { useCallback } from "react";
import { useDropzone } from "react-dropzone";

interface DragDropZoneProps {
  onFilesAdded: (files: File[]) => void;
}

export function DragDropZone({ onFilesAdded }: DragDropZoneProps) {

  const onDrop = useCallback((acceptedFiles: File[]) => {
    onFilesAdded(acceptedFiles);
  }, [onFilesAdded]);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
    },
    maxFiles: 10,
    maxSize: 10 * 1024 * 1024, // 10MB
    noClick: true, // Disable default click behavior so we can handle it manually
  });

  const handleChooseFiles = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    open(); // Programmatically open the file dialog
  }, [open]);

  return (
    <div
      {...getRootProps()}
      className={`
        border-2 border-dashed rounded-lg p-12 text-center transition-colors
        ${isDragActive 
          ? 'border-primary bg-primary/5 cursor-copy' 
          : 'border-border hover:border-primary hover:bg-accent/50 cursor-pointer'
        }
      `}
      data-testid="drag-drop-zone"
    >
      <input {...getInputProps()} data-testid="file-input" />
      <div className="space-y-4">
        <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
          <i className={`fas ${isDragActive ? 'fa-download' : 'fa-cloud-upload-alt'} text-primary text-2xl`}></i>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {isDragActive ? 'Drop images here' : 'Drag & drop images here'}
          </h3>
          <p className="text-muted-foreground mb-4">
            {isDragActive 
              ? 'Release to upload your images' 
              : 'JPEG, PNG, WebP supported • or click button below to browse'
            }
          </p>
          <button 
            type="button"
            onClick={handleChooseFiles}
            className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            data-testid="button-choose-files"
          >
            <i className="fas fa-folder-open mr-2"></i>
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
