import { useEffect, useState } from 'react';
import { SplashScreen } from 'expo-router';
import * as Font from 'expo-font';
import { Tajawal_300Light } from '@expo-google-fonts/tajawal/300Light';
import { Tajawal_400Regular } from '@expo-google-fonts/tajawal/400Regular';
import { Tajawal_500Medium } from '@expo-google-fonts/tajawal/500Medium';
import { Cairo_600SemiBold } from '@expo-google-fonts/cairo/600SemiBold';
import { Cairo_700Bold } from '@expo-google-fonts/cairo/700Bold';
import { Cairo_800ExtraBold } from '@expo-google-fonts/cairo/800ExtraBold';

/**
 * Loads fonts, then hides the native splash.
 * `isLoaded` turns true when loading finished (or failed) so the animated
 * splash knows it can exit.
 */
const useLoadResources = () => {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadResources = async () => {
      try {
        // Load fonts or other resources here
        await Font.loadAsync({
          // Same pair as the web dashboard: Tajawal for body text, Cairo for headings.
          clinica_300: Tajawal_300Light,
          clinica_400: Tajawal_400Regular,
          clinica_500: Tajawal_500Medium,
          clinica_600: Cairo_600SemiBold,
          clinica_700: Cairo_700Bold,
          clinica_800: Cairo_800ExtraBold,
        });
      } catch (e) {
        console.warn(e);
      } finally {
        setIsLoaded(true);
        SplashScreen.hideAsync();
      }
    };

    loadResources();
  }, []);

  return { isLoaded };
};

export default useLoadResources;
