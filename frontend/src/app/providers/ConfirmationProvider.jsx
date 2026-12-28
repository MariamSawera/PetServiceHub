import { useCallback, useRef, useState } from 'react';
import ConfirmationDialog from '../../components/ui/ConfirmationDialog';
import ConfirmationContext from './confirmationContext';

export function ConfirmationProvider({ children }) {
  const [request, setRequest] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const pendingRef = useRef(false);
  const submittingRef = useRef(false);
  const resolverRef = useRef(null);

  const confirm = useCallback((options) => {
    if (pendingRef.current) return Promise.resolve(false);

    pendingRef.current = true;
    setError('');
    setRequest(options);
    return new Promise((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const finish = useCallback((confirmed, fromSubmit = false) => {
    if (!pendingRef.current || (submittingRef.current && !fromSubmit)) return;

    pendingRef.current = false;
    setRequest(null);
    setError('');
    resolverRef.current?.(confirmed);
    resolverRef.current = null;
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!request || submittingRef.current) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setError('');
    try {
      await request.onConfirm?.();
      finish(true, true);
    } catch (confirmError) {
      setError(confirmError instanceof Error
        ? confirmError.message
        : 'Could not complete this action. Please try again.');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [finish, request]);

  return (
    <ConfirmationContext.Provider value={confirm}>
      {children}
      <ConfirmationDialog
        open={Boolean(request)}
        title={request?.title}
        description={request?.description}
        confirmText={request?.confirmText}
        cancelText={request?.cancelText}
        variant={request?.variant}
        isSubmitting={isSubmitting}
        error={error}
        onCancel={() => finish(false)}
        onConfirm={handleConfirm}
      />
    </ConfirmationContext.Provider>
  );
}
