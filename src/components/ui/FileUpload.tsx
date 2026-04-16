import React, { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import './FileUpload.css';

interface FileUploadProps {
    label: string;
    accept?: string;
    onFileSelect: (file: File) => void;
    error?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({ label, accept, onFileSelect, error }) => {
    const [dragActive, setDragActive] = useState(false);
    const [fileName, setFileName] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = (file: File) => {
        setFileName(file.name);
        onFileSelect(file);
    };

    return (
        <div className="file-upload-wrapper">
            <label className="input-label">{label}</label>
            <div
                className={`file-drop-area ${dragActive ? 'drag-active' : ''} ${error ? 'file-error' : ''}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
            >
                <input
                    ref={inputRef}
                    type="file"
                    accept={accept}
                    onChange={handleChange}
                    className="file-input-hidden"
                />
                <UploadCloud size={32} className="upload-icon" />
                <div className="upload-text">
                    {fileName ? (
                        <span className="file-name">{fileName}</span>
                    ) : (
                        <span>
                            <span className="text-gold font-medium">Click to upload</span> or drag and drop
                        </span>
                    )}
                </div>
                {!fileName && <div className="upload-hint">{accept ? `Accepted: ${accept}` : 'Any file'}</div>}
            </div>
            {error && <span className="input-error-msg">{error}</span>}
        </div>
    );
};
