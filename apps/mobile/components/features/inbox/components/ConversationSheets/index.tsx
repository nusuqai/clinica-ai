import AssignSheet from '../AssignSheet';
import EscalateSheet from '../EscalateSheet';
import LabelsSheet from '../LabelsSheet';
import ReminderSheet from '../ReminderSheet';
import { ConversationSheetsProps } from './types';

/** The dialogs opened from the conversation menu (see `useConversationActions`). */
export default function ConversationSheets({ sheet, isOpen, onClose }: ConversationSheetsProps) {
  if (!sheet) return null;
  const { key, conversation, messageId } = sheet;

  return (
    <>
      <LabelsSheet
        isVisible={isOpen && key === 'labels'}
        onClose={onClose}
        conversationId={conversation.id}
        selectedIds={conversation.labels.map((label) => label.id)}
      />
      <AssignSheet
        isVisible={isOpen && key === 'assign'}
        onClose={onClose}
        conversationId={conversation.id}
        currentMemberId={conversation.assignedTo?.memberId ?? null}
      />
      <ReminderSheet
        isVisible={isOpen && key === 'reminder'}
        onClose={onClose}
        conversationId={conversation.id}
      />
      <EscalateSheet
        isVisible={isOpen && key === 'escalate'}
        onClose={onClose}
        conversationId={conversation.id}
        messageId={messageId}
      />
    </>
  );
}
