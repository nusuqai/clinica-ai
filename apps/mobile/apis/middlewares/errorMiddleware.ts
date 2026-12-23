import { isRejectedWithValue, Middleware } from '@reduxjs/toolkit';
import HandleErrors from '@/utils/handleErrors';

type RejectedMeta = { arg?: { type?: 'query' | 'mutation' | 'infiniteQuery' } };

/**
 * Shows a toast when a mutation fails. Failed queries are not toasted: each
 * screen renders its own error state with a retry button instead.
 */
const rtkQueryErrorLogger: Middleware = () => (next) => (action) => {
  if (isRejectedWithValue(action)) {
    const meta = action.meta as RejectedMeta;
    if (meta?.arg?.type === 'mutation') {
      const payload = action.payload as { data?: Record<string, unknown> } | undefined;
      HandleErrors(payload?.data);
    }
  }

  return next(action);
};

export default rtkQueryErrorLogger;
