"use client";

import { createContext, useContext } from "react";
import { SAMPLE_SITE } from "@/lib/website/sample-data";
import { SAMPLE_SITES } from "@/lib/website/sites";
import type { SiteData, SitePage } from "@/lib/website/types";

/** What the options can point at: the clinic's records and the site's pages. */
interface EditorScope {
  data: SiteData;
  pages: SitePage[];
}

const ScopeContext = createContext<EditorScope>({
  data: SAMPLE_SITE,
  pages: SAMPLE_SITES[0].pages,
});

export const EditorScopeProvider = ScopeContext.Provider;
export const useEditorScope = () => useContext(ScopeContext);
