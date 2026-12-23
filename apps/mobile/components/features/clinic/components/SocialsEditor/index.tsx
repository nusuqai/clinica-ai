import { View } from 'react-native';
import { t } from 'i18next';
import { ClinicSocial } from '@/apis/services/clinic/types';
import { SocialPlatform } from '@/apis/@types/common';
import { Button, DropDown, Icon, IconButton, Input, Text } from '@/components/shared/ui';
import { SocialsEditorProps } from './types';
import styles from './styles';

export const SOCIAL_PLATFORM_LABELS: Record<SocialPlatform, string> = {
  FACEBOOK: 'CLINIC_SOCIAL_FACEBOOK',
  INSTAGRAM: 'CLINIC_SOCIAL_INSTAGRAM',
  X: 'CLINIC_SOCIAL_X',
  TIKTOK: 'CLINIC_SOCIAL_TIKTOK',
  YOUTUBE: 'CLINIC_SOCIAL_YOUTUBE',
  WEBSITE: 'CLINIC_SOCIAL_WEBSITE',
  OTHER: 'CLINIC_SOCIAL_OTHER',
};

const PLATFORMS = Object.keys(SOCIAL_PLATFORM_LABELS) as SocialPlatform[];

/** Editable list of social links (platform + url). */
export default function SocialsEditor({ value, onChange, error }: SocialsEditorProps) {
  const platformOptions = PLATFORMS.map((platform) => ({
    label: t(SOCIAL_PLATFORM_LABELS[platform]),
    value: platform,
  }));

  const updateRow = (index: number, patch: Partial<ClinicSocial>) =>
    onChange(value.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));

  return (
    <View style={styles.container}>
      {value.length === 0 && (
        <Text variant="sm" color="caption">
          CLINIC_NO_SOCIALS
        </Text>
      )}
      {value.map((row, index) => (
        // Rows have no id; the index is stable while editing.
        <View key={`social-${index}`} style={styles.row}>
          <View style={styles.rowHeader}>
            <Text variant="sm" color="body">
              {SOCIAL_PLATFORM_LABELS[row.platform]}
            </Text>
            <IconButton
              icon="trash2"
              tone="danger"
              accessibilityLabel="DELETE"
              onPress={() => onChange(value.filter((_, rowIndex) => rowIndex !== index))}
            />
          </View>
          <DropDown
            data={platformOptions}
            inputValue={row.platform}
            InputLabel="CLINIC_SOCIAL_PLATFORM"
            onChange={(next) => next && updateRow(index, { platform: next as SocialPlatform })}
          />
          <Input
            label="CLINIC_SOCIAL_URL"
            placeholder="CLINIC_SOCIAL_URL_PLACEHOLDER"
            keyboardType="url"
            autoCapitalize="none"
            value={row.url}
            onChange={(text) => updateRow(index, { url: text })}
            inputStyle={styles.ltr}
            prefix={<Icon name="link" size={18} color="caption" />}
          />
        </View>
      ))}
      {!!error && (
        <Text variant="xsm" color="danger">
          {error}
        </Text>
      )}
      <Button
        title="CLINIC_ADD_SOCIAL"
        variant="outlined"
        size="sm"
        prefix={<Icon name="plus" size={16} color="primary" />}
        onPress={() => onChange([...value, { platform: 'FACEBOOK', url: '' }])}
      />
    </View>
  );
}
