import React from 'react';
import { Image, StyleSheet } from 'react-native';
import ClinicaLogo from '@/assets/images/clinica-logo.png';

/** Clinica brand mark (same artwork as the web app's public/logo.png). */
export default function Logo({ width = 120, height = 90 }) {
  return (
    <Image
      source={ClinicaLogo}
      style={[styles.logo, { width, height }]}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    alignSelf: 'center',
  },
});
