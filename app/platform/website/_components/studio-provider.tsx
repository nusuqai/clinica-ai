"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { getSiteComponent } from "@/components/website/registry";
import type { ConfigValues, FieldValue } from "@/lib/website/fields";
import { PALETTES } from "@/lib/website/palettes";
import { DEFAULT_TYPE } from "@/lib/website/typography";
import type { Locale, MotionLevel, Palette, SiteTheme, TypeSettings } from "@/lib/website/types";

export type Device = "desktop" | "tablet" | "phone";

interface Studio {
  theme: SiteTheme;
  palettes: Palette[];
  customPalettes: Palette[];
  selectPalette: (id: string) => void;
  savePalette: (palette: Palette) => void;
  deletePalette: (id: string) => void;
  setType: (type: TypeSettings) => void;
  setMotion: (motion: MotionLevel) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  device: Device;
  setDevice: Dispatch<SetStateAction<Device>>;
  configOf: (componentId: string) => ConfigValues;
  setField: (componentId: string, key: string, value: FieldValue) => void;
  resetConfig: (componentId: string) => void;
}

const StudioContext = createContext<Studio | null>(null);

export function useStudio() {
  const studio = useContext(StudioContext);
  if (!studio) throw new Error("useStudio must be used inside <StudioProvider>");
  return studio;
}

/**
 * What is being tried out, shared by the three catalogue pages. It lives in
 * memory only: reloading the page returns everything to its defaults.
 */
export function StudioProvider({ children }: { children: ReactNode }) {
  const [customPalettes, setCustomPalettes] = useState<Palette[]>([]);
  const [paletteId, setPaletteId] = useState(PALETTES[0].id);
  const [type, setType] = useState(DEFAULT_TYPE);
  const [motion, setMotion] = useState<MotionLevel>("subtle");
  const [locale, setLocale] = useState<Locale>("ar");
  const [device, setDevice] = useState<Device>("desktop");
  /** Only the values changed from each component's defaults. */
  const [changes, setChanges] = useState<Record<string, ConfigValues>>({});

  const palettes = useMemo(() => [...customPalettes, ...PALETTES], [customPalettes]);
  const palette = palettes.find((p) => p.id === paletteId) ?? PALETTES[0];
  const theme = useMemo(() => ({ palette, type, motion }), [palette, type, motion]);

  const savePalette = useCallback((next: Palette) => {
    setCustomPalettes((list) =>
      list.some((p) => p.id === next.id)
        ? list.map((p) => (p.id === next.id ? next : p))
        : [next, ...list]
    );
    setPaletteId(next.id);
  }, []);

  const deletePalette = useCallback((id: string) => {
    setCustomPalettes((list) => list.filter((p) => p.id !== id));
  }, []);

  const configOf = useCallback(
    (id: string) => ({ ...getSiteComponent(id)?.defaults, ...changes[id] }),
    [changes]
  );

  const setField = useCallback((id: string, key: string, value: FieldValue) => {
    setChanges((all) => ({ ...all, [id]: { ...all[id], [key]: value } }));
  }, []);

  const resetConfig = useCallback((id: string) => {
    setChanges(({ [id]: _removed, ...rest }) => rest);
  }, []);

  return (
    <StudioContext.Provider
      value={{
        theme,
        palettes,
        customPalettes,
        selectPalette: setPaletteId,
        savePalette,
        deletePalette,
        setType,
        setMotion,
        locale,
        setLocale,
        device,
        setDevice,
        configOf,
        setField,
        resetConfig,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}
