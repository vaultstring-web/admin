// app/components/Modal.tsx
'use client';

import React from 'react';
import { X } from 'lucide-react';
import { useCallback } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  type?: 'default' | 'danger';
  backdropBlur?: boolean;
}

export const Modal = ({ 
  isOpen, 
  onClose, 
  title, 
  children, 
  footer, 
  type = 'default',
  backdropBlur = true
}: ModalProps) => {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Handle Escape key press
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  // Add/remove event listener for Escape key
  React.useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[200]"
      aria-labelledby="modal-title"
      role="dialog"
      aria-modal="true"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div
        className={`absolute inset-0 bg-neutral-light-heading/80 dark:bg-black/90 ${backdropBlur ? 'backdrop-blur-sm' : ''}`}
        aria-hidden="true"
        onClick={onClose}
      />
      <div className="relative z-[201] flex min-h-full items-center justify-center p-4">
        <div className="w-full max-w-lg overflow-hidden rounded-lg border border-neutral-light-border bg-white text-left shadow-xl dark:border-neutral-dark-border dark:bg-neutral-900">
          <div className="px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="flex justify-between items-center mb-4">
              <h3
                className={`text-lg font-medium leading-6 ${type === 'danger' ? 'text-red-600' : 'text-neutral-light-heading dark:text-neutral-dark-heading'}`}
                id="modal-title"
              >
                {title}
              </h3>
              <button
                onClick={onClose}
                className="text-neutral-light-text dark:text-neutral-dark-text hover:text-neutral-light-heading dark:hover:text-neutral-dark-heading focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-green"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-2 text-sm text-neutral-light-text dark:text-neutral-dark-text">
              {children}
            </div>
          </div>
          {footer && (
            <div className="px-4 py-3 bg-neutral-light-bg/50 dark:bg-neutral-dark-bg/50 sm:px-6 sm:flex sm:flex-row-reverse border-t border-neutral-light-border dark:border-neutral-dark-border">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
