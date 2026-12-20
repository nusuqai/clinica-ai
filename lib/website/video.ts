/** A video somewhere else that can play inside the page. */
export interface VideoEmbed {
  src: string;
  /** Its own cover, where the service gives one. */
  cover: string | null;
  tall: boolean;
}

/** YouTube, Vimeo and Instagram links. null = a file the browser plays itself. */
export function videoEmbed(url: string): VideoEmbed | null {
  let link: URL;
  try {
    link = new URL(url);
  } catch {
    return null;
  }
  const host = link.hostname.replace(/^(www|m)\./, "");
  const parts = link.pathname.split("/").filter(Boolean);
  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const short = parts[0] === "shorts";
    const id =
      host === "youtu.be"
        ? parts[0]
        : ["shorts", "embed", "live"].includes(parts[0])
          ? parts[1]
          : link.searchParams.get("v");
    return id && /^[\w-]{6,20}$/.test(id)
      ? {
          src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
          cover: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          tall: short,
        }
      : null;
  }
  if (host === "vimeo.com" && /^\d+$/.test(parts[0] ?? ""))
    return {
      src: `https://player.vimeo.com/video/${parts[0]}?autoplay=1`,
      cover: null,
      tall: false,
    };
  if (host === "instagram.com") {
    const at = parts.findIndex((p) => p === "reel" || p === "p" || p === "tv");
    const id = at >= 0 ? parts[at + 1] : undefined;
    return id && /^[\w-]+$/.test(id)
      ? { src: `https://www.instagram.com/${parts[at]}/${id}/embed`, cover: null, tall: true }
      : null;
  }
  return null;
}
