import { ActivityIndicator, TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import { Avatar, Icon, IconButton, Skeleton, Text } from '@/components/shared/ui';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { theme } from '@/utils/getTheme';
import { getContactName } from '../../utils';
import LabelChips from '../LabelChips';
import { ThreadHeaderProps } from './types';
import styles from './styles';

/** Chat header: back, contact, patient file, AI toggle, labels and the ⋮ menu. */
export default function ThreadHeader({
  conversation,
  onBack,
  onOpenMenu,
  onOpenPatient,
  onToggleAi,
  isTogglingAi,
}: ThreadHeaderProps) {
  const name = conversation ? getContactName(conversation) : '';
  const session = conversation?.currentSession;
  const showPhone = !!conversation?.whatsappPhone && name !== conversation.whatsappPhone;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <IconButton icon="chevronLeft" isDirectional onPress={onBack} accessibilityLabel="BACK" />
        {conversation ? (
          <>
            <Avatar name={name} size={Spacing.x10} />
            <View style={styles.identity}>
              <Text variant="lg" fontFamily="font700" autoTranslate={false} numberOfLines={1}>
                {name}
              </Text>
              {showPhone && (
                <Text variant="xsm" color="caption" autoTranslate={false} style={styles.ltr}>
                  {conversation.whatsappPhone}
                </Text>
              )}
            </View>
            {!!onOpenPatient && (
              <IconButton
                icon="circleUser"
                onPress={onOpenPatient}
                accessibilityLabel="INBOX_OPEN_PATIENT_FILE"
              />
            )}
            <IconButton
              icon="ellipsisVertical"
              onPress={onOpenMenu}
              accessibilityLabel="MORE_ACTIONS"
            />
          </>
        ) : (
          <View style={styles.identity}>
            <Skeleton width={140} height={16} />
          </View>
        )}
      </View>

      {!!conversation && (
        <View style={styles.subBar}>
          {!!session && (
            <TouchableOpacity
              style={[styles.aiPill, session.aiEnabled ? styles.aiOn : styles.aiOff]}
              onPress={onToggleAi}
              disabled={isTogglingAi}
              accessibilityRole="switch"
              accessibilityState={{ checked: session.aiEnabled, busy: isTogglingAi }}
              accessibilityLabel={t('INBOX_AI_TOGGLE_LABEL')}
            >
              {isTogglingAi ? (
                <ActivityIndicator size="small" color={COLORS[theme].icon.caption} />
              ) : (
                <Icon name="bot" size={14} color={session.aiEnabled ? 'success' : 'caption'} />
              )}
              <Text
                variant="xsm"
                fontFamily="font600"
                color={session.aiEnabled ? 'success' : 'body'}
              >
                {session.aiEnabled ? 'INBOX_AI_ON' : 'INBOX_AI_OFF'}
              </Text>
            </TouchableOpacity>
          )}
          {!!conversation.assignedTo && (
            <View style={styles.assignee}>
              <Icon name="userCheck" size={12} color="caption" />
              <Text variant="xsm" color="caption" autoTranslate={false} numberOfLines={1}>
                {conversation.assignedTo.fullName}
              </Text>
            </View>
          )}
          <LabelChips labels={conversation.labels} max={3} />
        </View>
      )}
    </View>
  );
}
