"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import type { ButtonLook } from "../parts";
import { cn } from "@/lib/utils";
import { useSite } from "../site-root";

/** A labelled box to type in, in the site's own colours. */
export function TextField({
  label,
  radius,
  hint,
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<"input">, "id"> & {
  label: string;
  radius: number;
  hint?: string;
}) {
  const own = useId();
  const { locale, live } = useSite();
  // A page has one form, so the name is enough. React's own ids can differ
  // between the server and a design that is downloaded separately.
  const id = live && props.name ? `field-${props.name}` : own;
  const [seen, setSeen] = useState(false);
  const secret = props.type === "password";
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-bold text-heading">
        {label}
      </label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={secret && seen ? "text" : props.type}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={cn(
            "h-12 w-full border border-border bg-surface px-4 text-text outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring",
            // Numbers and addresses read left to right, but line up with the form.
            ["email", "tel", "password"].includes(props.type ?? "") && "text-start [direction:ltr]",
            locale === "ar" &&
              ["email", "tel", "password"].includes(props.type ?? "") &&
              "text-right",
            secret && (locale === "ar" ? "pl-12" : "pr-12")
          )}
          style={{ borderRadius: radius }}
        />
        {secret && (
          <button
            type="button"
            onClick={() => setSeen(!seen)}
            aria-label={
              locale === "ar"
                ? seen
                  ? "إخفاء كلمة المرور"
                  : "إظهار كلمة المرور"
                : seen
                  ? "Hide password"
                  : "Show password"
            }
            className="absolute end-0 top-0 flex size-12 items-center justify-center text-muted-foreground hover:text-heading"
          >
            {seen ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-[length:var(--step-sm)] text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

const LOOKS: Partial<Record<ButtonLook, string>> = {
  solid: "bg-primary text-primary-foreground hover:bg-primary/90",
  outline: "border border-border text-heading hover:bg-secondary",
};

/** A button that does something here, rather than going somewhere. */
export function FormButton({
  look = "solid",
  radius,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"button"> & {
  look?: "solid" | "outline";
  radius: number;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 px-6 font-bold transition-[background-color,transform] [transition-duration:var(--motion-fast)] active:scale-[0.98] disabled:opacity-45",
        LOOKS[look],
        className
      )}
      style={{ borderRadius: radius }}
    >
      {children}
    </button>
  );
}
