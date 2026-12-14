"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    __siteReveal?: boolean;
  }
}

/**
 * Runs before the page paints (see SiteRenderer): turns scroll reveals on, and
 * shows everything if this component has not taken over a few seconds later.
 */
export const REVEAL_INIT_SCRIPT =
  "(function(){var d=document.documentElement;d.classList.add('site-js');" +
  "setTimeout(function(){if(!window.__siteReveal)d.classList.add('site-reveal-all')},4000)})()";

/**
 * Marks `[data-reveal]` elements with `data-in` as they enter the viewport;
 * the motion itself is CSS (components/site/site.css). The mark is a data
 * attribute, not a class, so React re-rendering an element never removes it.
 */
export function RevealRoot() {
  useEffect(() => {
    window.__siteReveal = true;
    const root = document.querySelector(".site-root");
    if (!root) return;
    const show = (el: Element) => el.setAttribute("data-in", "");
    if (!("IntersectionObserver" in window)) {
      root.querySelectorAll("[data-reveal]").forEach(show);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          show(entry.target);
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );
    const watch = (scope: ParentNode) =>
      scope.querySelectorAll("[data-reveal]:not([data-in])").forEach((el) => io.observe(el));
    watch(root);
    // Elements added later (a filter or tab switching what is rendered).
    const mo = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches("[data-reveal]:not([data-in])")) io.observe(node);
          watch(node);
        });
      }
    });
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
