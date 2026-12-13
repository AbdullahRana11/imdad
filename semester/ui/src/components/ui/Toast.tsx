import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { CloseIcon } from '../icons/Icons';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'ok' | 'error' | 'info';
}

interface ToastContextValue {
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let toastSeq = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = toastSeq++;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div className="toast-viewport" role="status" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast-item ${t.tone === 'error' ? 'toast-error' : t.tone === 'ok' ? 'toast-ok' : ''}`}
          >
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: 'var(--radius-lamp)',
                marginTop: 6,
                flexShrink: 0,
                background:
                  t.tone === 'error'
                    ? 'var(--urgency-critical)'
                    : t.tone === 'ok'
                      ? 'var(--signal-500)'
                      : 'var(--urgency-info)',
              }}
            />
            <span style={{ flex: 1 }}>{t.text}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              style={{
                border: 0,
                background: 'transparent',
                color: 'inherit',
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <CloseIcon size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}
