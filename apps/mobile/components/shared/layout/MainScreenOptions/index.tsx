import { NativeStackNavigationOptions } from 'expo-router';
import { CustomScreenOptions } from '../types';
import NavigationHeader from '../AppHeader';

/**
 * Builds stack options (custom header + transition) from header params.
 * Pass the result to a screen's `options` prop in a layout, e.g.
 * `<Stack.Screen name="x" options={createScreenOptions({ title: "X" })} />`.
 *
 * Screens can still change the header at runtime from inside the screen:
 * `<Stack.Screen options={{ title: patient.fullName, headerRight: () => <HeaderIconButton .../> }} />`
 * A runtime `title` is shown as-is (not translated); the layout title is a translation key.
 */
export function createScreenOptions(params?: CustomScreenOptions): NativeStackNavigationOptions {
  const { title, hasLogo, isBackArrowHidden, onPress } = params ?? {};

  return {
    animation: 'slide_from_right',
    animationDuration: 300,
    header: ({ options }) => {
      const runtimeTitle = typeof options.title === 'string' ? options.title : undefined;
      return (
        <NavigationHeader
          title={runtimeTitle ?? title}
          isTitleTranslated={!runtimeTitle}
          hasBackArrow={!isBackArrowHidden}
          hasLogo={hasLogo}
          right={options.headerRight?.({ canGoBack: true })}
          onPress={onPress}
        />
      );
    },
  };
}

/** Navigator-level `screenOptions`: a header with a back button and no title. */
export default function MainScreenOptions(): NativeStackNavigationOptions {
  return createScreenOptions();
}
