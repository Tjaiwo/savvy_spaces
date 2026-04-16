import React from 'react';
import './Input.css';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
    fullWidth?: boolean;
    suffix?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
    label,
    error,
    fullWidth = true,
    suffix,
    className = '',
    id,
    ...props
}) => {
    const inputId = id || `input-${label.replace(/\s+/g, '-').toLowerCase()}`;

    return (
        <div className={`input-wrapper ${fullWidth ? 'w-full' : ''} ${className}`}>
            <label htmlFor={inputId} className="input-label">
                {label}
            </label>
            <div className="input-inner">
                <input
                    id={inputId}
                    className={`input-field ${suffix ? 'input-has-suffix' : ''} ${error ? 'input-error' : ''}`}
                    {...props}
                />
                {suffix && <span className="input-suffix">{suffix}</span>}
            </div>
            {error && <span className="input-error-msg">{error}</span>}
        </div>
    );
};
