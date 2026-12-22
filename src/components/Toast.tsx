import React from 'react';

interface ToastProps {
  message: string;
  tone?: 'default' | 'error' | 'success';
}

export const Toast: React.FC<ToastProps> = ({ message, tone = 'default' }) => {
  return (
    <div className={`toast ${tone}`} role="status" aria-live="polite">
      {message}
    </div>
  );
};
