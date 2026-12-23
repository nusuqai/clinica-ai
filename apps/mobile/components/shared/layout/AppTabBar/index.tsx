import { LayoutChangeEvent, View } from 'react-native';
import React, { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Spacing from '@/constants/Spacing';
import { iconsListType } from '@/@types/mainTypes';
import { Tabs } from 'expo-router';
import TabItem from './TabItem';
import styles, { TAB_BAR_PADDING, TAB_GAP } from './styles';

// Props that expo-router's <Tabs tabBar={...} /> passes to a custom tab bar.
type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

interface AppTabBarProps extends BottomTabBarProps {
  /** Icon per route name. */
  icons: Record<string, iconsListType>;
  /** Route names to leave out (tabs the user has no permission for). */
  hiddenRoutes?: string[];
}

const INDICATOR_TIMING = {
  duration: 260,
  easing: Easing.out(Easing.cubic),
  reduceMotion: ReduceMotion.System,
};

/**
 * Floating tab bar. The active pill slides to the selected tab.
 * In RTL the row is mirrored, so the pill offset is measured from the start edge.
 */
const TabBar = ({
  state,
  descriptors,
  emitter,
  navigateToTab,
  icons,
  hiddenRoutes = [],
}: AppTabBarProps) => {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const indicatorX = useSharedValue(0);

  const visibleRoutes = state.routes.filter((route) => !hiddenRoutes.includes(route.name));
  const focusedKey = state.routes[state.index]?.key;
  const visibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((route) => route.key === focusedKey)
  );

  const tabCount = visibleRoutes.length;
  const tabWidth =
    barWidth > 0 ? (barWidth - TAB_BAR_PADDING * 2 - TAB_GAP * (tabCount - 1)) / tabCount : 0;

  useEffect(() => {
    if (!tabWidth) return;
    indicatorX.value = withTiming(
      TAB_BAR_PADDING + visibleIndex * (tabWidth + TAB_GAP),
      INDICATOR_TIMING
    );
  }, [visibleIndex, tabWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    start: indicatorX.value,
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  };

  const handlePress = (route: (typeof state.routes)[number], isFocused: boolean) => {
    const event = emitter.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });

    if (!isFocused && !event.defaultPrevented) {
      navigateToTab(route.key);
    }
  };

  return (
    <View style={[styles.tabbarContainer, { bottom: Math.max(insets.bottom, Spacing.x3) }]}>
      <View style={styles.tabbar} onLayout={handleLayout}>
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[styles.indicator, { width: tabWidth }, indicatorStyle]}
          />
        )}
        {visibleRoutes.map((route) => {
          const { options } = descriptors[route.key];
          const label = typeof options.title === 'string' ? options.title : route.name;
          const isFocused = route.key === focusedKey;

          return (
            <TabItem
              key={route.key}
              icon={icons[route.name] ?? 'home'}
              label={label}
              isFocused={isFocused}
              onPress={() => handlePress(route, isFocused)}
            />
          );
        })}
      </View>
    </View>
  );
};

export default TabBar;
