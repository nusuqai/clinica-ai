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
import { SITE_COMPONENTS } from "@/components/website/registry";
import { SampleMedia } from "./media-library";
import { darkPalette, PALETTES } from "@/lib/website/palettes";
import { same } from "@/lib/website/same";
import { SAMPLE_SITES } from "@/lib/website/sites";
import { DEFAULT_TYPE } from "@/lib/website/typography";
import type {
  DarkMode,
  Locale,
  MotionLevel,
  Palette,
  Scheme,
  Site,
  SiteBrand,
  SiteSection,
  SiteTheme,
  TypeSettings,
} from "@/lib/website/types";

export type Device = "desktop" | "tablet" | "phone";

/** The catalogue's sample clinic has no pictures of its own. */
const NO_BRAND: SiteBrand = { logo: null, logoDark: null, icon: null, shareImage: null };

const UNTOUCHED: Record<string, SiteSection> = Object.fromEntries(
  SITE_COMPONENTS.map((c) => [c.id, { component: c.id }])
);

interface Studio {
  theme: SiteTheme;
  palettes: Palette[];
  customPalettes: Palette[];
  selectPalette: (id: string) => void;
  savePalette: (palette: Palette) => void;
  deletePalette: (id: string) => void;
  setType: (type: TypeSettings) => void;
  setMotion: (motion: MotionLevel) => void;
  setDarkMode: (darkMode: DarkMode) => void;
  setBrand: (brand: SiteBrand) => void;
  /** Light or dark: what the preview draws and the panels edit. */
  scheme: Scheme;
  setScheme: (scheme: Scheme) => void;
  /** The palette's colours for the open mode. */
  schemePalette: Palette;
  /** Puts on the colours, fonts and motion a site was saved with. */
  wearTheme: (theme: SiteTheme) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  device: Device;
  setDevice: Dispatch<SetStateAction<Device>>;
  /** A component as it stands in the catalogue. */
  sectionOf: (componentId: string) => SiteSection;
  setSection: (section: SiteSection) => void;
  sites: Site[];
  updateSite: (id: string, change: (site: Site) => Site) => void;
}

const StudioContext = createContext<Studio | null>(null);

export function useStudio() {
  const studio = useContext(StudioContext);
  if (!studio) throw new Error("useStudio must be used inside <StudioProvider>");
  return studio;
}

/**
 * What is being tried out, shared by the catalogue pages. It lives in
 * memory only: reloading the page returns everything to its defaults.
 */
export function StudioProvider({ children }: { children: ReactNode }) {
  const [customPalettes, setCustomPalettes] = useState<Palette[]>([]);
  const [paletteId, setPaletteId] = useState(PALETTES[0].id);
  const [type, setType] = useState(DEFAULT_TYPE);
  const [motion, setMotion] = useState<MotionLevel>("subtle");
  const [darkMode, setDarkMode] = useState<DarkMode>({ enabled: false });
  const [brand, setBrand] = useState<SiteBrand>(NO_BRAND);
  const [scheme, setScheme] = useState<Scheme>("light");
  const [locale, setLocale] = useState<Locale>("ar");
  const [device, setDevice] = useState<Device>("desktop");
  const [sections, setSections] = useState<Record<string, SiteSection>>({});

  const [sites, setSites] = useState(SAMPLE_SITES);

  const palettes = useMemo(() => [...customPalettes, ...PALETTES], [customPalettes]);
  const palette = palettes.find((p) => p.id === paletteId) ?? PALETTES[0];
  const theme = useMemo(
    () => ({ palette, type, motion, darkMode, brand }),
    [palette, type, motion, darkMode, brand]
  );
  const schemePalette = useMemo(
    () => (scheme === "dark" ? darkPalette(palette) : palette),
    [scheme, palette]
  );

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

  const wearTheme = useCallback(
    ({ palette, type, motion, darkMode, brand }: SiteTheme) => {
      const ready = PALETTES.find((p) => p.id === palette.id);
      const unchanged = ready && same(ready, palette);
      // A ready palette that changed since: the site keeps the colours it had.
      if (unchanged) setPaletteId(palette.id);
      else savePalette(ready ? { ...palette, id: `${palette.id}-saved` } : palette);
      setType(type);
      setMotion(motion);
      setDarkMode(darkMode);
      setBrand(brand);
    },
    [savePalette]
  );

  const sectionOf = useCallback(
    (id: string): SiteSection => sections[id] ?? UNTOUCHED[id] ?? { component: id },
    [sections]
  );
  const setSection = useCallback(
    (section: SiteSection) => setSections((all) => ({ ...all, [section.component]: section })),
    []
  );

  const updateSite = useCallback(
    (id: string, change: (site: Site) => Site) =>
      setSites((all) => all.map((s) => (s.id === id ? change(s) : s))),
    []
  );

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
        setDarkMode,
        setBrand,
        scheme,
        setScheme,
        schemePalette,
        wearTheme,
        locale,
        setLocale,
        device,
        setDevice,
        sectionOf,
        setSection,
        sites,
        updateSite,
      }}
    >
      <SampleMedia>{children}</SampleMedia>
    </StudioContext.Provider>
  );
}
