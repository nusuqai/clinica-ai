import { useId, type ComponentPropsWithoutRef, type ElementType } from "react";
import { imageViewCss } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";

/**
 * The box an image sits in. Without a view it is just the section's own box;
 * with one, a small scoped stylesheet sets its shape, width, fit, focus and
 * zoom for each screen size. Plain CSS: it is right from the first paint, on
 * the server, in the editor's preview and on the live site alike.
 */
export function Frame<T extends ElementType = "div">({
  as,
  view,
  className,
  children,
  ...rest
}: {
  as?: T;
  /** An `imageView` option of the section. */
  view: unknown;
} & Omit<ComponentPropsWithoutRef<T>, "as">) {
  const Tag: ElementType = as ?? "div";
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const css = view ? imageViewCss(id, view) : "";
  return (
    <Tag {...rest} data-frame={css ? id : undefined} className={cn(css && "site-frame", className)}>
      {css && <style>{css}</style>}
      {children}
    </Tag>
  );
}
