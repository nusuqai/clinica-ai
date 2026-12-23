import { ConversationSheetState } from '../../hooks/useConversationActions';

export interface ConversationSheetsProps {
  sheet: ConversationSheetState | null;
  isOpen: boolean;
  onClose: () => void;
}
