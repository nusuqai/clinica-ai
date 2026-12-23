import { SheetManager } from 'react-native-actions-sheet';
import {
  ActionsSheetPayload,
  ConfirmSheetPayload,
  ConfirmSheetResult,
  InputSheetPayload,
} from './types';

/**
 * Promise helpers for the shared sheets (registered once in app/_layout.tsx).
 * @example
 * const { confirmed, reason } = await showConfirm({ title: 'CANCEL_APPOINTMENT', isDestructive: true,
 *   reason: { label: 'CANCELLATION_REASON' } });
 */
export async function showConfirm(payload: ConfirmSheetPayload): Promise<ConfirmSheetResult> {
  const result = await SheetManager.show('confirm-sheet', { payload });
  return result ?? { confirmed: false };
}

/** Resolves with the chosen action key, or undefined when dismissed. */
export async function showActions(payload: ActionsSheetPayload): Promise<string | undefined> {
  const result = await SheetManager.show('actions-sheet', { payload });
  return result?.key;
}

/** Resolves with the entered text, or undefined when dismissed. */
export async function showInput(payload: InputSheetPayload): Promise<string | undefined> {
  const result = await SheetManager.show('input-sheet', { payload });
  return result?.value;
}
