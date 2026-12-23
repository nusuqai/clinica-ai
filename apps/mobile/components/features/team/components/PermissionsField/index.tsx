import { Fragment } from 'react';
import { View } from 'react-native';
import { ALL_PERMISSIONS, PermissionKey } from '@/apis/services/auth/types';
import { Badge, Text } from '@/components/shared/ui';
import { PERMISSION_META, SCOPE_LABEL } from '../../constants';
import ChoiceRow from '../ChoiceRow';
import { PermissionsFieldProps } from './types';
import styles from './styles';

/** A checkbox per permission key, with whether it applies per branch or clinic-wide. */
export default function PermissionsField({ value, onChange, error }: PermissionsFieldProps) {
  const toggle = (key: PermissionKey) =>
    onChange(value.includes(key) ? value.filter((item) => item !== key) : [...value, key]);

  return (
    <View>
      {ALL_PERMISSIONS.map((key, index) => {
        const meta = PERMISSION_META[key];
        return (
          <Fragment key={key}>
            {index > 0 && <View style={styles.divider} />}
            <ChoiceRow
              label={meta.label}
              autoTranslate
              isSelected={value.includes(key)}
              onPress={() => toggle(key)}
              trailing={
                <Badge
                  label={SCOPE_LABEL[meta.scope]}
                  tone={meta.scope === 'branch' ? 'info' : 'neutral'}
                  size="sm"
                />
              }
            />
          </Fragment>
        );
      })}
      {!!error && (
        <Text variant="sm" color="danger" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}
