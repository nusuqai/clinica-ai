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
import { PALETTES } from "@/lib/website/palettes";
import { SAMPLE_IMAGES } from "@/lib/website/sample-data";
import { same } from "@/lib/website/same";
import { SAMPLE_SITES } from "@/lib/website/sites";
import { DEFAULT_TYPE } from "@/lib/website/typography";
import type {
  Locale,
  MotionLevel,
  Palette,
  Site,
  SiteSection,
  SiteTheme,
  TypeSettings,
} from "@/lib/website/types";

export type Device = "desktop" | "tablet" | "phone";

export interface MediaFile {
  kind: "image" | "video";
  url: string;
  label: string;
}

const SAMPLE_MEDIA: MediaFile[] = [
  ...SAMPLE_IMAGES.map((image) => ({ kind: "image" as const, ...image })),
  { kind: "video", url: "/website-samples/lobby.mp4", label: "جولة في المدخل" },
  { kind: "video", url: "/website-samples/reel.mp4", label: "فيديو طولي" },
];
const UNTOUCHED: Record<string, SiteSection> = Object.fromEntries(
  SITE_COMPONENTS.map((c) => [c.id, { component: c.id }])
);
const MAX_MB = { image: 10, video: 50 };

interface Studio {
  theme: SiteTheme;
  palettes: Palette[];
  customPalettes: Palette[];
  selectPalette: (id: string) => void;
  savePalette: (palette: Palette) => void;
  deletePalette: (id: string) => void;
  setType: (type: TypeSettings) => void;
  setMotion: (motion: MotionLevel) => void;
  /** Puts on the colours, fonts and motion a site was saved with. */
  wearTheme: (theme: SiteTheme) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  device: Device;
  setDevice: Dispatch<SetStateAction<Device>>;
  /** A component as it stands in the catalogue. */
  sectionOf: (componentId: string) => SiteSection;
  setSection: (section: SiteSection) => void;
  media: MediaFile[];
  /** Keeps files for this visit only. Returns what was added and what was wrong. */
  addMedia: (
    files: File[],
    kind: MediaFile["kind"]
  ) => { added: MediaFile[]; problem: string | null };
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
  const [locale, setLocale] = useState<Locale>("ar");
  const [device, setDevice] = useState<Device>("desktop");
  const [sections, setSections] = useState<Record<string, SiteSection>>({});

  const [media, setMedia] = useState(SAMPLE_MEDIA);
  const [sites, setSites] = useState(SAMPLE_SITES);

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

  const wearTheme = useCallback(
    ({ palette, type, motion }: SiteTheme) => {
      const ready = PALETTES.find((p) => p.id === palette.id);
      const unchanged = ready && same(ready, palette);
      // A ready palette that changed since: the site keeps the colours it had.
      if (unchanged) setPaletteId(palette.id);
      else savePalette(ready ? { ...palette, id: `${palette.id}-saved` } : palette);
      setType(type);
      setMotion(motion);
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

  const addMedia = useCallback((files: File[], kind: MediaFile["kind"]) => {
    const fits = files.filter(
      (f) => f.type.startsWith(`${kind}/`) && f.size <= MAX_MB[kind] * 1024 * 1024
    );
    const added = fits.map((f) => ({ kind, url: URL.createObjectURL(f), label: f.name }));
    setMedia((all) => [...added, ...all]);
    const refused = files.filter((f) => !fits.includes(f)).map((f) => f.name);
    return {
      added,
      problem: refused.length
        ? `لم تتم إضافة: ${refused.join("، ")}. المسموح ${kind === "image" ? "صور" : "فيديو"} حتى ${MAX_MB[kind]} ميجابايت.`
        : null,
    };
  }, []);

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
        wearTheme,
        locale,
        setLocale,
        device,
        setDevice,
        sectionOf,
        setSection,
        media,
        addMedia,
        sites,
        updateSite,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}
