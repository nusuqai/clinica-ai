"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BAND_CANVAS, SectionIntro } from "./landing-ui";

const FAQS = [
  {
    question: "كيف أحجز موعداً مع طبيب؟",
    answer:
      'اختر الطبيب المناسب من قائمة الأطباء، ثم اضغط "احجز موعد"، واختر اليوم المتاح والوقت الذي يناسبك، وأكّد الحجز.',
  },
  {
    question: "هل يمكنني إلغاء أو تعديل موعدي؟",
    answer: "نعم، يمكنك إلغاء موعدك من لوحة التحكم الخاصة بك في أي وقت قبل موعد الحجز.",
  },
  {
    question: "هل الحجز مجاني؟",
    answer: "الحجز عبر المنصة مجاني بالكامل، وتُدفع رسوم الكشف مباشرة في العيادة حسب سعر كل طبيب.",
  },
  {
    question: "ماذا لو لم تظهر مواعيد متاحة لطبيب معين؟",
    answer:
      "يعني ذلك أن الطبيب ليس لديه أوقات متاحة حالياً ضمن الفترة القادمة، حاول التحقق لاحقاً أو اختر طبيباً آخر بنفس التخصص.",
  },
];

// Single-doctor clinic: same questions, no "pick a doctor / another doctor".
const SOLO_FAQS = [
  {
    question: "كيف أحجز موعداً؟",
    answer: 'اضغط "احجز موعد" في قسم الطبيب، ثم اختر اليوم المتاح والوقت الذي يناسبك، وأكّد الحجز.',
  },
  FAQS[1],
  {
    question: "هل الحجز مجاني؟",
    answer: "الحجز عبر الموقع مجاني بالكامل، وتُدفع رسوم الكشف مباشرة في العيادة.",
  },
  {
    question: "ماذا لو لم تظهر مواعيد متاحة؟",
    answer:
      "يعني ذلك أنه لا توجد أوقات متاحة حالياً ضمن الفترة القادمة، حاول التحقق لاحقاً أو تواصل مع العيادة.",
  },
];

export function FAQSection({ solo = false }: { solo?: boolean }) {
  const faqs = solo ? SOLO_FAQS : FAQS;
  return (
    <section id="faq" className={`${BAND_CANVAS} border-b-0`}>
      <div className="mx-auto w-full max-w-[920px] px-4 sm:px-6 lg:px-8">
        <SectionIntro
          kicker="قبل الحجز"
          title="الأسئلة الشائعة"
          description="إجابات على أكثر الأسئلة تكراراً حول الحجز"
        />

        <Accordion
          type="single"
          collapsible
          defaultValue="0"
          className="overflow-hidden rounded-[18px] border border-border bg-surface"
        >
          {faqs.map((faq, i) => (
            <AccordionItem
              key={faq.question}
              value={String(i)}
              className="border-b border-border last:border-b-0"
            >
              <AccordionTrigger className="px-6 py-5 font-heading text-base font-medium text-text hover:no-underline [&>svg]:text-accent">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="px-6 pb-5">
                <p className="font-sans text-sm leading-[1.8] text-text/60">{faq.answer}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        {/* Closing call to action */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[18px] bg-primary px-6 py-7 text-white sm:px-8">
          <div>
            <p className="mb-1 font-sans text-xs text-accent">احجز في ثوانٍ</p>
            <h3 className="font-heading text-xl font-semibold">جاهز لحجز موعدك؟</h3>
            <p className="mt-1 font-sans text-sm text-white/80">
              {solo
                ? "اختر اليوم والوقت المناسبين لك وأكّد الحجز."
                : "اختر الطبيب واليوم والوقت المناسبين لك وأكّد الحجز."}
            </p>
          </div>
          <Button
            asChild
            variant="accent"
            className="group h-auto gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold shadow-[0_12px_28px_-8px_rgb(var(--brand-accent)/0.6)] hover:bg-accent hover:opacity-95"
          >
            <a href="#book">
              احجز موعدك الآن
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
