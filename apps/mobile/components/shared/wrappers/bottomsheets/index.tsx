import { registerSheet, SheetDefinition } from 'react-native-actions-sheet';
import ConfirmSheet from './confirmSheet';
import ActionsSheet from './actionsSheet';
import InputSheet from './inputSheet';
import {
  ActionsSheetPayload,
  ActionsSheetResult,
  ConfirmSheetPayload,
  ConfirmSheetResult,
  InputSheetPayload,
  InputSheetResult,
} from './types';

registerSheet('confirm-sheet', ConfirmSheet);
registerSheet('actions-sheet', ActionsSheet);
registerSheet('input-sheet', InputSheet);

declare module 'react-native-actions-sheet' {
  interface Sheets {
    'confirm-sheet': SheetDefinition<{
      payload: ConfirmSheetPayload;
      returnValue: ConfirmSheetResult;
    }>;
    'actions-sheet': SheetDefinition<{
      payload: ActionsSheetPayload;
      returnValue: ActionsSheetResult;
    }>;
    'input-sheet': SheetDefinition<{
      payload: InputSheetPayload;
      returnValue: InputSheetResult;
    }>;
  }
}
export default {};
