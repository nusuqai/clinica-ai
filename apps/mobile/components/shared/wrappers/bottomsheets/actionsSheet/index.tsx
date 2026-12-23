import { TouchableOpacity, View } from 'react-native';
import { SheetManager, SheetProps } from 'react-native-actions-sheet';
import Text from '@/components/shared/ui/Text/Base';
import Icon from '@/components/shared/ui/Icon';
import SheetWrapper from '../sheetWrapper';
import styles from './styles';

/** List of actions for an item (the ⋮ menu). Open it with `showActions()`. */
export default function ActionsSheet(props: SheetProps<'actions-sheet'>) {
  const { title, autoTranslateTitle = false, actions } = props.payload ?? { actions: [] };

  return (
    <SheetWrapper sheetId={props.sheetId} showSeperateLine={false}>
      <View style={styles.body}>
        {!!title && (
          <Text variant="lg" isCentered autoTranslate={autoTranslateTitle} style={styles.title}>
            {title}
          </Text>
        )}
        {actions.map((action) => (
          <TouchableOpacity
            key={action.key}
            style={styles.action}
            onPress={() => SheetManager.hide(props.sheetId, { payload: { key: action.key } })}
            accessibilityRole="button"
          >
            {!!action.icon && (
              <Icon
                name={action.icon}
                size={20}
                color={action.isDestructive ? 'danger' : 'secondary'}
              />
            )}
            <Text
              variant="md"
              fontFamily="font500"
              color={action.isDestructive ? 'danger' : 'heading'}
            >
              {action.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SheetWrapper>
  );
}
