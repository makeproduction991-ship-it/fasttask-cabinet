import { useEffect, useId } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { X } from 'lucide-react';

type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: ModalSize;
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

function Modal({ isOpen, onClose, title, children, size = 'md' }: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className={`modal-content w-full ${SIZE_CLASSES[size]} rounded-xl border border-[#E7EAF0] bg-white shadow-2xl`}
      >
        <div className="flex items-center justify-between border-b border-[#E7EAF0] px-6 py-4">
          <h2
            id={titleId}
            className="text-base font-semibold text-[#202B3C]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            title="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] transition-colors hover:bg-[#F6F7F9] hover:text-[#202B3C] focus:outline-none focus:ring-2 focus:ring-[#B99A62]/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 text-[#202B3C]">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Modal;
