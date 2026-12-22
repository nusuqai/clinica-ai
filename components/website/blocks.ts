import { ALIGN_OPTIONS } from "./align";
import type { Block, Field } from "@/lib/website/fields";
import type { SiteComponent } from "./define";
import { BOOK_ACTION, STAT_FIELDS, WHATSAPP_ACTION } from "./sections/kit";

/**
 * The pieces a custom section is made of, described the same way as a
 * component's options so the same editor draws them. The "component" piece
 * holds any ready section, and gets its options from that section.
 */
export interface BlockType {
  type: string;
  label: string;
  fields: Field[];
  defaults: Record<string, unknown>;
}

const ALIGN: Field = {
  type: "select",
  key: "align",
  label: "المحاذاة",
  group: "layout",
  options: ALIGN_OPTIONS,
};

export const BLOCK_TYPES: BlockType[] = [
  {
    type: "heading",
    label: "عنوان",
    fields: [
      { type: "text", key: "text", label: "العنوان", group: "content", multiline: true },
      {
        type: "select",
        key: "size",
        label: "المقاس",
        group: "style",
        options: [
          { value: "small", label: "صغير" },
          { value: "medium", label: "متوسط" },
          { value: "large", label: "كبير" },
        ],
      },
      { type: "boolean", key: "gradient", label: "تلوين بالتدرج", group: "style" },
      ALIGN,
    ],
    defaults: {
      text: { ar: "عنوان جديد", en: "New heading" },
      size: "medium",
      gradient: false,
      align: "start",
    },
  },
  {
    type: "text",
    label: "نص",
    fields: [
      { type: "text", key: "text", label: "النص", group: "content", multiline: true },
      { type: "boolean", key: "large", label: "خط أكبر", group: "style" },
      ALIGN,
    ],
    defaults: {
      text: { ar: "اكتب هنا ما تريد قوله.", en: "Write what you want to say." },
      large: true,
      align: "start",
    },
  },
  {
    type: "buttons",
    label: "أزرار",
    fields: [
      { type: "actions", key: "actions", label: "الأزرار", group: "content", max: 4 },
      ALIGN,
    ],
    defaults: { actions: [BOOK_ACTION, WHATSAPP_ACTION], align: "start" },
  },
  {
    type: "image",
    label: "صورة",
    fields: [
      { type: "image", key: "image", label: "الصورة", group: "content" },
      { type: "text", key: "caption", label: "وصف الصورة", group: "content" },
      {
        type: "select",
        key: "ratio",
        label: "الأبعاد",
        group: "layout",
        options: [
          { value: "4 / 5", label: "طولية" },
          { value: "1 / 1", label: "مربعة" },
          { value: "4 / 3", label: "عرضية" },
          { value: "21 / 9", label: "بانوراما" },
        ],
      },
      {
        type: "imageView",
        key: "imageView",
        label: "عرض الصورة",
        description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
        group: "style",
        image: "image",
      },
    ],
    defaults: {
      image: "/landing/hero-suite.jpg",
      caption: { ar: "", en: "" },
      ratio: "4 / 3",
      imageView: {},
    },
  },
  {
    type: "video",
    label: "فيديو",
    fields: [
      { type: "video", key: "video", label: "الفيديو", group: "content" },
      { type: "image", key: "poster", label: "صورة الغلاف", group: "content" },
      { type: "text", key: "title", label: "العنوان", group: "content" },
    ],
    defaults: {
      video: "/website-samples/lobby.mp4",
      poster: "/landing/hero-suite.jpg",
      title: { ar: "جولة في العيادة", en: "Clinic tour" },
    },
  },
  {
    type: "list",
    label: "قائمة نقاط",
    fields: [
      {
        type: "items",
        key: "items",
        label: "النقاط",
        group: "content",
        max: 12,
        itemFields: [{ key: "label", label: "النص" }],
      },
    ],
    defaults: {
      items: [
        { label: { ar: "سعر مكتوب قبل أن تبدأ", en: "A written price before you start" } },
        { label: { ar: "طبيب واحد يتابعك", en: "One doctor follows you" } },
      ],
    },
  },
  {
    type: "numbers",
    label: "أرقام تعدّ",
    fields: [
      {
        type: "items",
        key: "items",
        label: "الأرقام",
        group: "content",
        max: 6,
        itemFields: STAT_FIELDS,
      },
    ],
    defaults: {
      items: [
        { value: { ar: "+١٢", en: "12+" }, label: { ar: "سنة خبرة", en: "years of experience" } },
        { value: { ar: "٣", en: "3" }, label: { ar: "فروع", en: "branches" } },
      ],
    },
  },
  {
    type: "component",
    label: "مكوّن جاهز",
    fields: [],
    defaults: { component: "reviews", variant: "cards" },
  },
];

export const blockType = (type: string) => BLOCK_TYPES.find((b) => b.type === type);

export const newBlock = (type: string): Block => ({
  type,
  place: type === "component" ? "full" : "start",
  config: structuredClone(blockType(type)?.defaults ?? {}),
});

/** Whole-page pieces and the custom section itself cannot sit inside a section. */
const NOT_INSIDE = ["hero", "ticker", "custom"];
export const canEmbed = (c: SiteComponent) =>
  !c.only && !["frame", "flows"].includes(c.group) && !NOT_INSIDE.includes(c.id);

/** Options the surrounding section already decides. */
export const OUTER_KEYS = ["background", "maxWidth", "paddingY"];
