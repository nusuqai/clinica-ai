export type CustomScreenOptions = {
  /** Translation key for the header title. A screen can override it at runtime with
   *  `<Stack.Screen options={{ title: patient.fullName }} />` (shown untranslated). */
  title?: string;
  hasLogo?: boolean;
  isBackArrowHidden?: boolean;
  onPress?: () => void;
};
