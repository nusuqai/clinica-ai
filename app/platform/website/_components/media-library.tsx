"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { SAMPLE_IMAGES } from "@/lib/website/sample-data";
import {
  addMediaLinkAction,
  finishMediaUploadAction,
  startMediaUploadAction,
} from "@/server/actions/website";
import type { MediaItem } from "@/server/services/websiteMedia";

export type MediaKind = "image" | "video";
export interface MediaFile {
  kind: MediaKind;
  url: string;
  label: string;
}

interface MediaLibrary {
  media: MediaFile[];
  /** Returns what was added, and what was wrong with the rest. */
  add: (files: File[], kind: MediaKind) => Promise<{ added: MediaFile[]; problem: string | null }>;
  /** Returns what is wrong with the address, or null. */
  addLink: (url: string, kind: MediaKind) => Promise<string | null>;
}

const LibraryContext = createContext<MediaLibrary | null>(null);

export function useMediaLibrary() {
  const library = useContext(LibraryContext);
  if (!library) throw new Error("useMediaLibrary must be used inside a media library");
  return library;
}

const SAMPLES: MediaFile[] = [
  ...SAMPLE_IMAGES.map((image) => ({ kind: "image" as const, ...image })),
  { kind: "video", url: "/website-samples/lobby.mp4", label: "جولة في المدخل" },
  { kind: "video", url: "/website-samples/reel.mp4", label: "فيديو طولي" },
];

const WRONG_KIND = { image: "ليست صورة.", video: "ليس فيديو." };
const named = (files: File[], why: string) => `${files.map((f) => f.name).join("، ")}: ${why}`;

/** For trying components out: files stay in this tab and are never sent anywhere. */
export function SampleMedia({ children }: { children: ReactNode }) {
  const [media, setMedia] = useState(SAMPLES);
  const library = useMemo<MediaLibrary>(
    () => ({
      media,
      add: async (files, kind) => {
        const fits = files.filter((f) => f.type.startsWith(`${kind}/`));
        const added = fits.map((f) => ({ kind, url: URL.createObjectURL(f), label: f.name }));
        setMedia((all) => [...added, ...all]);
        const refused = files.filter((f) => !fits.includes(f));
        return { added, problem: refused.length ? named(refused, WRONG_KIND[kind]) : null };
      },
      addLink: async () => null,
    }),
    [media]
  );
  return <LibraryContext.Provider value={library}>{children}</LibraryContext.Provider>;
}

/** The clinic's own files, kept in the storage bucket. */
export function ClinicMedia({
  clinicId,
  initial,
  children,
}: {
  clinicId: string;
  initial: MediaItem[];
  children: ReactNode;
}) {
  const [media, setMedia] = useState<MediaFile[]>(initial);
  const put = useCallback(
    (item: MediaFile) => setMedia((all) => [item, ...all.filter((m) => m.url !== item.url)]),
    []
  );

  const library = useMemo<MediaLibrary>(() => {
    /** Straight from the browser to the bucket; the server then checks and resizes. */
    const upload = async (file: File): Promise<MediaFile | string> => {
      const started = await startMediaUploadAction(clinicId, { type: file.type, size: file.size });
      if (!started.ok) return started.error;
      const { bucket, path, token } = started.data;
      const { error } = await createClient()
        .storage.from(bucket)
        .uploadToSignedUrl(path, token, file, { contentType: file.type });
      if (error) return "تعذّر الرفع. تحقق من الإنترنت ثم أعد المحاولة.";
      // The description is read to visitors, so a name like IMG_2034 is worse than none.
      const name = file.name.replace(/\.\w+$/, "");
      const label = /[\u0600-\u06ff]/.test(name) ? name : "";
      const done = await finishMediaUploadAction(clinicId, path, label);
      return done.ok ? done.data : done.error;
    };
    return {
      media,
      add: async (files, kind) => {
        const added: MediaFile[] = [];
        const problems: string[] = [];
        for (const file of files) {
          const result = file.type.startsWith(`${kind}/`)
            ? await upload(file).catch(() => "تعذّر الرفع. أعد المحاولة.")
            : WRONG_KIND[kind];
          if (typeof result === "string") problems.push(named([file], result));
          else {
            added.push(result);
            put(result);
          }
        }
        return { added, problem: problems.join(" ") || null };
      },
      addLink: async (url, kind) => {
        if (url.startsWith("/")) return null;
        try {
          const result = await addMediaLinkAction(clinicId, kind, url);
          if (!result.ok) return result.error;
          put(result.data);
          return null;
        } catch {
          return "تعذّر حفظ الرابط. أعد المحاولة.";
        }
      },
    };
  }, [media, clinicId, put]);
  return <LibraryContext.Provider value={library}>{children}</LibraryContext.Provider>;
}
