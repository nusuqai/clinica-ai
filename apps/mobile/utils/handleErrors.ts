import Toast from 'react-native-toast-message';
import i18n from 'i18next';

type ErrorPayload = Record<string, unknown> | string | null | undefined;

const showErrorToast = (msg: string) => {
  Toast.show({
    type: 'error',
    text1: i18n.t('ERROR'),
    text2: msg,
  });
};

/** Picks a readable message out of a backend error body (NestJS or DRF shaped). */
export function getErrorMessage(err: ErrorPayload): string | undefined {
  if (!err) return undefined;
  if (typeof err === 'string') return err;

  const details = err.details as { reason?: string } | string[] | undefined;
  if (details && !Array.isArray(details) && details.reason) return details.reason;
  // NestJS validation errors: { message: string[] }
  if (Array.isArray(err.message) && err.message.length) return err.message.join(', ');
  if (typeof err.message === 'string' && err.message) return err.message;
  if (Array.isArray(details) && details.length) return details.join(', ');
  if (typeof err.detail === 'string' && err.detail) return err.detail;

  const firstValue = Object.values(err)[0];
  if (typeof firstValue === 'string' && firstValue) return firstValue;
  if (Array.isArray(firstValue) && typeof firstValue[0] === 'string') return firstValue[0];
  return undefined;
}

export default function HandleErrors(err: ErrorPayload) {
  if (__DEV__) console.log('err=>:', err);
  showErrorToast(getErrorMessage(err) || i18n.t('UNEXPECTED_ERROR'));
}
