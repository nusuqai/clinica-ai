import { iconsListType } from '@/@types/mainTypes';

export interface ConfirmSheetPayload {
  /** Translation key. */
  title: string;
  /** Translation key (or plain text with `autoTranslate: false`). */
  description?: string;
  autoTranslate?: boolean;
  /** Translation key. Defaults to CONFIRM. */
  confirmTitle?: string;
  isDestructive?: boolean;
  /** Ask for a reason before confirming (cancel appointment, adjust balance...). */
  reason?: {
    /** Translation key. */
    label: string;
    placeholder?: string;
    isRequired?: boolean;
  };
}

export interface ConfirmSheetResult {
  confirmed: boolean;
  reason?: string;
}

export interface SheetAction {
  key: string;
  /** Translation key. */
  label: string;
  icon?: iconsListType;
  isDestructive?: boolean;
}

export interface ActionsSheetPayload {
  /** Plain text (e.g. the patient's name) unless `autoTranslateTitle`. */
  title?: string;
  autoTranslateTitle?: boolean;
  actions: SheetAction[];
}

export interface ActionsSheetResult {
  key?: string;
}

export interface InputSheetPayload {
  /** Translation key. */
  title: string;
  /** Translation key. */
  label?: string;
  placeholder?: string;
  initialValue?: string;
  isMultiline?: boolean;
  isRequired?: boolean;
  keyboardType?: 'default' | 'numeric' | 'phone-pad' | 'email-address';
  /** Translation key. Defaults to SAVE. */
  confirmTitle?: string;
}

export interface InputSheetResult {
  value?: string;
}
