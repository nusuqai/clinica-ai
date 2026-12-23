import { t } from 'i18next';
import { Icon } from '@/components/shared/ui';
import { ltrIsolate } from '../../utils';
import InboxSheet from '../InboxSheet';
import SelectRow from '../SelectRow';
import { SenderNumberSheetProps } from './types';

/** Choose which clinic WhatsApp number the reply leaves from. */
export default function SenderNumberSheet({
  isVisible,
  onClose,
  numbers,
  selectedId,
  onSelect,
}: SenderNumberSheetProps) {
  return (
    <InboxSheet isVisible={isVisible} onClose={onClose} title="INBOX_SEND_FROM_NUMBER">
      {numbers.map((number) => (
        <SelectRow
          key={number.id}
          title={number.label || ltrIsolate(number.phone)}
          subtitle={
            number.label
              ? ltrIsolate(number.phone)
              : number.isDefault
                ? t('INBOX_DEFAULT_NUMBER')
                : undefined
          }
          leading={<Icon name="smartphone" size={18} color="caption" />}
          isSelected={number.id === selectedId}
          onPress={() => {
            onSelect(number.id);
            onClose();
          }}
        />
      ))}
    </InboxSheet>
  );
}
