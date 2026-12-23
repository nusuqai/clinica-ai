import { ActivityIndicator, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { ThemedView } from '@/components/shared/ui';
import { COLORS } from '@/constants/Colors';
import { theme } from '@/utils/getTheme';
import useInitialRouting from '../hooks/useInitialRouting';

/** Entry route: restores the session, then redirects to the role home or login. */
const InitialScreen = () => {
  const { targetPath } = useInitialRouting();

  if (!targetPath) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" color={COLORS[theme].icon.action} />
      </ThemedView>
    );
  }

  return <Redirect href={targetPath} />;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default InitialScreen;
