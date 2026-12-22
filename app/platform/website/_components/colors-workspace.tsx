"use client";

import { Check, Copy, Moon, Plus, Sun, Trash2, TriangleAlert } from "lucide-react";
import { useId } from "react";
import { SiteButton } from "@/components/website/parts";
import { SiteRoot } from "@/components/website/site-root";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import {
  TONES,
  autoDark,
  createPalette,
  darkGradients,
  gradientCss,
  paletteChecks,
  suggestGradients,
} from "@/lib/website/colors";
import { darkPalette } from "@/lib/website/palettes";
import { same } from "@/lib/website/same";
import type { GradientSlot, Palette, Scheme, SchemeColors } from "@/lib/website/types";
import { DarkModeControl } from "./dark-mode-control";
import { ColorInput } from "./color-input";
import { GradientEditor } from "./gradient-editor";
import { useStudio } from "./studio-provider";

type ColorKey = "primary" | "secondary" | "accent" | "background" | "surface" | "foreground";

const COLORS: { key: ColorKey; label: string; use: string }[] = [
  { key: "primary", label: "الأساسي", use: "الأزرار والعناوين. عادةً لون الشعار." },
  { key: "accent", label: "التمييز", use: "لمسات صغيرة تلفت النظر." },
  { key: "secondary", label: "الثانوي", use: "مساحات خفيفة وتدرجات." },
  { key: "background", label: "خلفية الصفحة", use: "تحت كل الأقسام." },
  { key: "surface", label: "السطح", use: "البطاقات والقوائم." },
  { key: "foreground", label: "النص", use: "الفقرات." },
];

const GRADIENTS: { key: GradientSlot; label: string }[] = [
  { key: "brand", label: "تدرج العلامة" },
  { key: "deep", label: "تدرج عميق" },
  { key: "soft", label: "تدرج ناعم" },
];

/** Choose a palette, or make the clinic's own, and see it on real elements. */
export function ColorsWorkspace() {
  const studio = useStudio();
  const { palette } = studio.theme;
  // Light or dark: the colours shown and edited are that mode's.
  const shown = studio.schemePalette;
  const dark = studio.scheme === "dark";
  const isCustom = studio.customPalettes.some((p) => p.id === palette.id);

  const startFrom = (source: Palette, ar: string, en: string) =>
    studio.savePalette({
      ...source,
      id: `custom-${Date.now()}`,
      name: { ar, en },
      description: "لوحة خاصة بالعيادة",
    });

  return (
    <div className="flex flex-col lg:grid lg:h-full lg:grid-cols-[240px_minmax(0,1fr)_340px]">
      <nav
        aria-label="لوحات الألوان"
        className="border-b border-border bg-card p-3 lg:overflow-y-auto lg:border-b-0 lg:border-e"
      >
        <Button
          className="mb-4 w-full"
          onClick={() =>
            startFrom(
              createPalette({
                id: "",
                name: { ar: "", en: "" },
                primary: palette.primary,
                accent: palette.accent,
              }),
              "لوحة جديدة",
              "New palette"
            )
          }
        >
          <Plus />
          لوحة جديدة
        </Button>
        <ul className="grid grid-cols-2 gap-1 lg:grid-cols-1">
          {studio.palettes.map((ready) => {
            const active = ready.id === palette.id;
            const p = dark ? darkPalette(ready) : ready;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => studio.selectPalette(ready.id)}
                  className={cn(
                    "w-full rounded-xl p-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                    active ? "bg-muted" : "hover:bg-muted/60"
                  )}
                >
                  <span className="flex h-10 overflow-hidden rounded-lg ring-1 ring-inset ring-black/10">
                    <span className="flex-[4]" style={{ backgroundColor: p.primary }} />
                    <span className="flex-[2]" style={{ backgroundColor: p.accent }} />
                    <span className="flex-[2]" style={{ backgroundColor: p.secondary }} />
                    <span className="flex-[3]" style={{ backgroundColor: p.background }} />
                  </span>
                  <span className="mt-1.5 flex items-center justify-between gap-2 px-1 font-sans text-sm text-foreground">
                    <span className={cn("truncate", active && "font-medium")}>{p.name.ar}</span>
                    {active && <Check className="size-4 shrink-0 text-primary" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <section aria-label="اللوحة على عناصر الموقع" className="min-w-0 lg:overflow-y-auto">
        <PaletteSpecimen />
      </section>

      <aside
        aria-label="تفاصيل اللوحة"
        className="border-t border-border bg-card p-4 lg:overflow-y-auto lg:border-s lg:border-t-0"
      >
        <SchemeSwitch />
        {dark && (
          <div className="mb-5">
            <DarkModeControl />
          </div>
        )}
        {isCustom ? (
          <PaletteEditor palette={palette} />
        ) : (
          <>
            <h2 className="font-heading text-base font-bold text-foreground">{palette.name.ar}</h2>
            <p className="mt-1 font-sans text-[13px] leading-relaxed text-muted-foreground">
              {palette.description}
            </p>
            <Button
              variant="outline"
              className="mt-4 w-full"
              onClick={() =>
                startFrom(palette, `${palette.name.ar} (نسخة)`, `${palette.name.en} (copy)`)
              }
            >
              <Copy />
              خصّص نسخة منها
            </Button>
            <dl className="mt-6 space-y-3">
              {COLORS.map(({ key, label, use }) => (
                <div key={key} className="flex items-center gap-3">
                  <span
                    className="size-10 shrink-0 rounded-lg ring-1 ring-inset ring-black/10"
                    style={{ backgroundColor: shown[key] }}
                  />
                  <div className="min-w-0 flex-1 font-sans">
                    <dt className="text-sm font-medium text-foreground">{label}</dt>
                    <dd className="text-xs text-muted-foreground">{use}</dd>
                  </div>
                  <code className="font-sans text-xs tabular-nums text-muted-foreground" dir="ltr">
                    {shown[key].toUpperCase()}
                  </code>
                </div>
              ))}
            </dl>
          </>
        )}
        <Checks palette={shown} />
      </aside>
    </div>
  );
}

/** Which mode's colours the page shows: the same switch as the preview's. */
function SchemeSwitch() {
  const { scheme, setScheme } = useStudio();
  return (
    <ToggleGroup
      type="single"
      aria-label="وضع الألوان"
      value={scheme}
      onValueChange={(v) => v && setScheme(v as Scheme)}
      className="mb-4 grid grid-cols-2 gap-0.5 rounded-lg bg-muted p-0.5"
    >
      <ToggleGroupItem
        value="light"
        className="h-9 gap-2 data-[state=on]:bg-card data-[state=on]:shadow-sm"
      >
        <Sun className="size-4" />
        الفاتح
      </ToggleGroupItem>
      <ToggleGroupItem
        value="dark"
        className="h-9 gap-2 data-[state=on]:bg-card data-[state=on]:shadow-sm"
      >
        <Moon className="size-4" />
        الداكن
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

function PaletteEditor({ palette }: { palette: Palette }) {
  const { savePalette, deletePalette, scheme } = useStudio();
  const id = useId();
  const dark = scheme === "dark";
  // The colours of the open mode; dark ones are worked out until edited.
  const colours: SchemeColors = dark ? (palette.dark ?? autoDark(palette)) : palette;
  const gradientsFor = (c: SchemeColors) => (dark ? darkGradients(c) : suggestGradients(c));
  const put = (next: SchemeColors) =>
    savePalette(dark ? { ...palette, dark: next } : { ...palette, ...next });

  const setColor = (key: ColorKey, color: string) => {
    const next = { ...colours, [key]: color };
    // Gradients follow the colours until someone edits them by hand.
    const automatic = same(colours.gradients, gradientsFor(colours));
    const updated = automatic ? { ...next, gradients: gradientsFor(next) } : next;
    if (dark) return put(updated);
    // So do dark colours that were never edited.
    const followDark = !palette.dark || same(palette.dark, autoDark(palette));
    const light = { ...palette, ...updated };
    savePalette(followDark ? { ...light, dark: autoDark(light) } : light);
  };

  return (
    <Tabs defaultValue="colors" dir="rtl">
      <div className="flex gap-2">
        <div className="flex-1">
          <label htmlFor={`${id}-name`} className="font-sans text-sm font-medium text-foreground">
            اسم اللوحة
          </label>
          <Input
            id={`${id}-name`}
            className="mt-1.5"
            value={palette.name.ar}
            onChange={(e) =>
              savePalette({ ...palette, name: { ar: e.target.value, en: e.target.value } })
            }
          />
        </div>
        <Button
          variant="ghost-destructive"
          size="icon"
          className="mt-7"
          aria-label="حذف اللوحة"
          onClick={() => deletePalette(palette.id)}
        >
          <Trash2 />
        </Button>
      </div>
      <TabsList className="mt-4 grid w-full grid-cols-2">
        <TabsTrigger value="colors">الألوان</TabsTrigger>
        <TabsTrigger value="gradients">التدرجات</TabsTrigger>
      </TabsList>
      <TabsContent value="colors" className="mt-4 space-y-4">
        {COLORS.map(({ key, label, use }) => (
          <div key={key}>
            <label htmlFor={`${id}-${key}`} className="font-sans text-sm font-medium">
              {label}
            </label>
            <p className="mb-1.5 font-sans text-xs text-muted-foreground">{use}</p>
            <ColorInput
              id={`${id}-${key}`}
              value={colours[key]}
              onChange={(color) => setColor(key, color)}
            />
          </div>
        ))}
        {dark && (
          <Button variant="outline" className="w-full" onClick={() => put(autoDark(palette))}>
            اقترح ألوانًا داكنة من الفاتحة
          </Button>
        )}
      </TabsContent>
      <TabsContent value="gradients" className="mt-4 space-y-6">
        {GRADIENTS.map(({ key, label }) => (
          <div key={key}>
            <h3 className="mb-2 font-sans text-sm font-medium">{label}</h3>
            <GradientEditor
              value={colours.gradients[key]}
              onChange={(gradient) =>
                put({ ...colours, gradients: { ...colours.gradients, [key]: gradient } })
              }
            />
          </div>
        ))}
        <Button
          variant="outline"
          className="w-full"
          onClick={() => put({ ...colours, gradients: gradientsFor(colours) })}
        >
          اقترح تدرجات من الألوان
        </Button>
      </TabsContent>
    </Tabs>
  );
}

/** Which text and background pairs read well. Problems first; they never block. */
function Checks({ palette }: { palette: Palette }) {
  const checks = paletteChecks(palette).sort((a, b) => Number(a.ok) - Number(b.ok));
  const failed = checks.filter((c) => !c.ok).length;
  return (
    <section className="mt-8 border-t border-border pt-5">
      <h3 className="font-sans text-sm font-medium text-foreground">وضوح القراءة</h3>
      <p className="mt-0.5 font-sans text-xs leading-relaxed text-muted-foreground" role="status">
        {failed
          ? "الألوان المعلّمة صعبة القراءة. غمّق أحد اللونين أو فتّح الآخر."
          : "كل النصوص واضحة على خلفياتها."}
      </p>
      <ul className="mt-3 space-y-2">
        {checks.map((c) => (
          <li key={c.label} className="flex items-center gap-3 font-sans text-[13px]">
            <span
              aria-hidden
              className="flex h-7 w-10 shrink-0 items-center justify-center rounded-md text-sm font-medium ring-1 ring-inset ring-black/10"
              style={{
                color: c.foreground,
                background:
                  c.background.length > 1
                    ? gradientCss({ type: "linear", angle: 90, stops: c.background })
                    : c.background[0],
              }}
            >
              أب
            </span>
            <span className="flex-1">{c.label}</span>
            <span className="tabular-nums text-muted-foreground">{c.ratio.toFixed(1)}</span>
            {c.ok ? (
              <Check className="size-4 text-emerald-600" aria-label="واضح" />
            ) : (
              <TriangleAlert className="size-4 text-amber-600" aria-label="صعب القراءة" />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The same small piece of a site on every background the palette offers. */
function PaletteSpecimen() {
  const { theme, scheme } = useStudio();
  return (
    <SiteRoot theme={theme} locale="ar" scheme={scheme}>
      <div className="px-6 py-10 md:px-10">
        <p className="site-heading w-fit text-[length:var(--step-5)] text-heading">
          رعاية تبدأ بالاستماع إليك
        </p>
        <p className="site-heading site-heading-gradient w-fit text-[length:var(--step-5)]">
          وعنوان بتدرج العلامة
        </p>
        <p className="mt-4 max-w-[56ch]">
          هكذا يظهر النص العادي على خلفية الصفحة،{" "}
          <a href="#" className="font-bold text-brand-ink underline underline-offset-4">
            وهذا رابط داخله
          </a>
          ، <span className="text-muted-foreground">وهذا نص ثانوي أهدأ.</span>
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <SiteButton radius={12}>احجز موعدك</SiteButton>
          <SiteButton radius={12} look="gradient">
            احجز موعدك
          </SiteButton>
          <SiteButton radius={12} look="outline">
            اتصل بنا
          </SiteButton>
          <SiteButton radius={12} look="soft">
            اعرف المزيد
          </SiteButton>
        </div>
      </div>
      <div className="grid md:grid-cols-2">
        {TONES.filter((tone) => tone.value !== "page").map((tone) => (
          <div key={tone.value} data-tone={tone.value} className="px-6 py-8 md:px-10">
            <p className="site-heading text-[length:var(--step-2)] text-heading">{tone.label}</p>
            <p className="mt-1">
              نص الفقرة، <span className="text-muted-foreground">ونص ثانوي،</span>{" "}
              <a href="#" className="font-bold text-brand-ink underline underline-offset-4">
                ورابط
              </a>
              .
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <SiteButton radius={12}>احجز موعدك</SiteButton>
              <span className="rounded-lg border border-border bg-surface px-4 py-2 text-heading">
                بطاقة
              </span>
              <span className="rounded-lg bg-accent px-4 py-2 text-accent-foreground">تمييز</span>
            </div>
          </div>
        ))}
      </div>
    </SiteRoot>
  );
}
