"use client";

import { Check, MailCheck, UserPlus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import type { ListItem } from "@/lib/website/fields";
import { accentVars } from "@/lib/website/colors";
import { t, type Background, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import {
  forgotPassword,
  joinClinic,
  resendClinicSignupOtp,
  setNewPassword,
  signIn,
  startClinicSignup,
  verifyClinicSignup,
} from "@/server/actions/auth";
import { defineDesign, type SectionProps } from "../define";
import { SiteLogo, useBackground } from "../parts";
import { useSite, A } from "../site-root";
import { Photo } from "../sections/shared";
import { FormButton, TextField } from "./form";

type Screen = "login" | "register" | "verify" | "forgot" | "reset";

interface Config {
  screen: Screen;
  heading: L10n;
  text: L10n;
  points: ListItem[];
  image: string | null;
  showLogo: boolean;
  showName: boolean;
  layout: "split" | "card" | "photo";
  flip: boolean;
  background: Background;
  accentColor: string | null;
  radius: number;
}

const l = (ar: string, en: string): L10n => ({ ar, en });

/** The standard wording. A heading or text of its own replaces it. */
const SCREENS: Record<
  Screen,
  { heading: L10n; text: L10n; submit: L10n; next: string; other?: [L10n, L10n, string] }
> = {
  login: {
    heading: l("تسجيل الدخول", "Sign in"),
    text: l("احجز مواعيدك وتابعها من مكان واحد.", "Book and follow your visits in one place."),
    submit: l("دخول", "Sign in"),
    next: "/",
    other: [l("ليس لديك حساب؟", "No account yet?"), l("أنشئ حسابًا", "Create one"), "/register"],
  },
  register: {
    heading: l("إنشاء حساب", "Create an account"),
    text: l(
      "مرة واحدة فقط، وبعدها تحجز بضغطتين.",
      "Once only. After that, booking takes a moment."
    ),
    submit: l("إنشاء الحساب", "Create account"),
    next: "/verify-otp",
    other: [l("لديك حساب؟", "Already have an account?"), l("سجل دخولك", "Sign in"), "/login"],
  },
  verify: {
    heading: l("اكتب كود التأكيد", "Enter the code"),
    text: l("أرسلنا كودًا من ٦ أرقام إلى بريدك.", "We sent a 6-digit code to your email."),
    submit: l("تأكيد", "Confirm"),
    next: "/",
    other: [
      l("لم يصلك الكود؟", "No code yet?"),
      l("ارجع وصحح البريد", "Correct your email"),
      "/register",
    ],
  },
  forgot: {
    heading: l("نسيت كلمة المرور؟", "Forgot your password?"),
    text: l(
      "اكتب بريدك لنرسل إليك رابط تغييرها.",
      "Enter your email and we will send a reset link."
    ),
    submit: l("إرسال الرابط", "Send the link"),
    next: "",
    other: [l("تذكرتها؟", "Remembered it?"), l("سجل دخولك", "Sign in"), "/login"],
  },
  reset: {
    heading: l("كلمة مرور جديدة", "New password"),
    text: l("٨ أحرف على الأقل.", "At least 8 characters."),
    submit: l("حفظ كلمة المرور", "Save password"),
    next: "/login",
  },
};

function AuthFlow({ config: c, data }: SectionProps<Config>) {
  const { locale, palette } = useSite();
  const band = useBackground(c.background);
  const accent = accentVars(c.accentColor, c.background, palette) as CSSProperties;
  const photo = c.layout === "photo";
  const form = (
    <div className="w-full max-w-md">
      {c.showLogo && (
        <SiteLogo data={data} size={44} showName={c.showName} className="mb-9 w-fit" />
      )}
      <AuthForm key={c.screen} config={c} clinic={t(data.name, locale)} />
    </div>
  );
  const points = c.points.length > 0 && (
    <ul className="space-y-3 text-[length:var(--step-1)]">
      {c.points.map((p, i) => (
        <li key={i} className="flex gap-3">
          <Check aria-hidden className="mt-1 size-5 shrink-0" />
          {t(p.label, locale)}
        </li>
      ))}
    </ul>
  );

  if (c.layout === "split")
    return (
      <section
        id="account"
        {...band}
        style={{ ...band.style, ...accent }}
        className="grid min-h-[640px] flex-1 lg:grid-cols-2"
      >
        <div className="flex items-center justify-center px-5 py-12 md:px-10">{form}</div>
        {c.image && (
          <div className={cn("relative max-lg:hidden", c.flip && "-order-1")}>
            <Photo src={c.image} className="absolute inset-0" />
            {points && (
              <div
                data-tone="gradient-brand"
                className="absolute inset-x-8 bottom-8 p-7 text-text"
                style={{ borderRadius: c.radius * 1.4 }}
              >
                {points}
              </div>
            )}
          </div>
        )}
      </section>
    );

  return (
    <section
      id="account"
      {...band}
      style={{ ...band.style, ...accent }}
      className="relative isolate flex min-h-[640px] flex-1 items-center justify-center px-4 py-12"
    >
      {photo && c.image && (
        <div aria-hidden className="absolute inset-0 -z-10">
          <Photo src={c.image} />
          <div className="absolute inset-0 bg-black/45" />
        </div>
      )}
      <div
        data-tone="surface"
        className="w-full max-w-[520px] bg-surface p-6 shadow-xl md:p-10"
        style={{ borderRadius: c.radius * 1.6 }}
      >
        {form}
      </div>
    </section>
  );
}

/** Codes and phone numbers may be typed with Arabic figures. */
const latinDigits = (text: string) =>
  text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));

type Reply =
  | {
      error?: string;
      needsJoin?: boolean;
      needsLogin?: boolean;
      retryAfter?: number;
      success?: boolean;
    }
  | undefined
  | void;

/** What each screen asks the system to do. On success most of them move on by themselves. */
const SUBMIT: Record<Screen, (form: FormData) => Promise<Reply>> = {
  login: signIn,
  register: startClinicSignup,
  verify: verifyClinicSignup,
  forgot: forgotPassword,
  reset: setNewPassword,
};

function AuthForm({ config: c, clinic }: { config: Config; clinic: string }) {
  const { locale, live } = useSite();
  const ar = locale === "ar";
  const screen = SCREENS[c.screen];
  const address = useSearchParams();
  const email = address?.get("email") ?? "";
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState("");
  const [knownAccount, setKnownAccount] = useState(false);
  /** Right password, but an account of another clinic: kept to create it here too. */
  const [joining, setJoining] = useState<FormData | null>(null);
  const [busy, start] = useTransition();
  /** False until the scripts run: before that the browser would send the form itself. */
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const onward = useRef<HTMLAnchorElement>(null);
  const radius = c.radius * 0.75;

  const run = (action: () => Promise<Reply>, then?: (reply: Reply) => void) =>
    start(async () => {
      setProblem("");
      setKnownAccount(false);
      const reply = await action().catch((e): Reply => {
        // Moving to another page is also thrown; only real failures stop here.
        if (typeof e?.digest === "string") throw e;
        return { error: "انقطع الاتصال. حاول مرة أخرى." };
      });
      if (reply?.error) setProblem(reply.error);
      if (reply?.needsLogin) setKnownAccount(true);
      if (!reply?.error) then?.(reply);
    });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const typed = new FormData(e.currentTarget);
    if (typed.has("confirmPassword") && typed.get("confirmPassword") !== typed.get("password"))
      return setProblem(ar ? "كلمتا المرور غير متطابقتين." : "The two passwords are different.");
    setProblem("");
    if (!live) {
      // The studio only shows the way from one screen to the next.
      if (c.screen === "forgot") setSent(true);
      else onward.current?.click();
      return;
    }
    for (const key of ["phone", "token"])
      if (typed.has(key)) typed.set(key, latinDigits(String(typed.get(key))));
    run(
      () => SUBMIT[c.screen](typed),
      (reply) => {
        if (reply?.needsJoin) setJoining(typed);
        if (c.screen === "forgot") setSent(true);
      }
    );
  };

  const title = (text: ReactNode) => (
    <h1 className="site-heading text-[length:var(--step-4)] text-heading">{text}</h1>
  );
  const link = "inline-flex items-center font-bold text-brand-ink underline underline-offset-4";
  const alert = problem && (
    <div role="alert" className="font-bold text-heading">
      {problem}{" "}
      {knownAccount && (
        <A href="/login" className={link}>
          سجل دخولك
        </A>
      )}
    </div>
  );

  if (sent)
    return (
      <div role="status">
        <MailCheck aria-hidden className="mb-5 size-12 text-brand-ink" />
        {title(ar ? "راجع بريدك" : "Check your email")}
        <p className="mt-2 text-[length:var(--step-1)]">
          {ar
            ? "إن كان البريد مسجلًا لدينا، ستجد فيه رابطًا لتغيير كلمة المرور."
            : "If this email has an account, you will find a link to change the password."}
        </p>
        <A href="/login" className={cn(link, "mt-6 min-h-11")}>
          {ar ? "ارجع لتسجيل الدخول" : "Back to sign in"}
        </A>
      </div>
    );

  if (joining)
    return (
      <div>
        <UserPlus aria-hidden className="mb-5 size-12 text-brand-ink" />
        {title(`أول مرة لك في ${clinic}`)}
        <p className="mb-7 mt-2 text-[length:var(--step-1)]">
          لديك حساب في عيادة أخرى تستخدم نفس النظام. أضفه إلى {clinic} لتحجز به هنا أيضًا.
        </p>
        {alert}
        <FormButton
          radius={radius}
          disabled={busy}
          className="mt-3 w-full"
          onClick={() => run(() => joinClinic(joining))}
        >
          {busy ? "لحظة…" : `إضافة حسابي إلى ${clinic}`}
        </FormButton>
        <button
          type="button"
          onClick={() => setJoining(null)}
          className={cn(link, "mt-4 min-h-11")}
        >
          الدخول بحساب آخر
        </button>
      </div>
    );

  const password = (
    <TextField
      label={ar ? "كلمة المرور" : "Password"}
      name="password"
      type="password"
      autoComplete={c.screen === "login" ? "current-password" : "new-password"}
      minLength={c.screen === "login" ? undefined : 8}
      required
      radius={radius}
    />
  );

  return (
    <>
      {title(t(c.heading, locale) || t(screen.heading, locale))}
      <p className="mt-2 text-[length:var(--step-1)] text-muted-foreground">
        {t(c.text, locale) || t(screen.text, locale)}
        {c.screen === "verify" && email && (
          <bdi dir="ltr" className="block font-bold text-heading">
            {email}
          </bdi>
        )}
      </p>
      {c.screen === "login" && address?.get("reset") === "success" && (
        <p role="status" className="mt-5 font-bold text-heading">
          {ar ? "تغيرت كلمة المرور. ادخل بالجديدة." : "Password changed. Sign in with the new one."}
        </p>
      )}
      {/* "post" keeps a password out of the address whatever happens. */}
      <form method="post" onSubmit={submit} className="mt-8 space-y-5">
        {c.screen === "register" && (
          <>
            <TextField
              label={ar ? "الاسم الكامل" : "Full name"}
              name="fullName"
              autoComplete="name"
              required
              radius={radius}
            />
            <TextField
              label={ar ? "رقم الهاتف" : "Phone"}
              name="phone"
              type="tel"
              autoComplete="tel"
              defaultValue={address?.get("phone") ?? undefined}
              placeholder="201000000000"
              hint={
                ar
                  ? "رقم واتساب مع كود الدولة، بدون +."
                  : "WhatsApp number with country code, no +."
              }
              required
              radius={radius}
            />
          </>
        )}
        {["login", "register", "forgot"].includes(c.screen) && (
          <TextField
            label={ar ? "البريد الإلكتروني" : "Email"}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            required
            radius={radius}
          />
        )}
        {c.screen === "verify" && (
          <>
            <input type="hidden" name="email" value={email} />
            <TextField
              label={ar ? "الكود" : "Code"}
              name="token"
              type="tel"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9٠-٩]{6}"
              maxLength={6}
              placeholder="000000"
              required
              radius={radius}
            />
          </>
        )}
        {["login", "register", "reset"].includes(c.screen) && password}
        {["register", "reset"].includes(c.screen) && (
          <TextField
            label={ar ? "كلمة المرور مرة أخرى" : "Password again"}
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            radius={radius}
          />
        )}
        {c.screen === "login" && (
          <A
            href="/forgot-password"
            className="inline-flex min-h-9 items-center text-brand-ink underline underline-offset-4"
          >
            {ar ? "نسيت كلمة المرور؟" : "Forgot your password?"}
          </A>
        )}
        {alert}
        <FormButton type="submit" radius={radius} disabled={busy || !ready} className="w-full">
          {busy ? (ar ? "لحظة…" : "One moment…") : t(screen.submit, locale)}
        </FormButton>
        {!live && (
          <A ref={onward} href={screen.next} hidden tabIndex={-1} aria-hidden>
            {t(screen.submit, locale)}
          </A>
        )}
      </form>
      {c.screen === "verify" && live && <Resend email={email} first={live.resendIn ?? 0} />}
      {screen.other && (
        <p className="mt-7">
          {t(screen.other[0], locale)}{" "}
          <A href={screen.other[2]} className={cn(link, "min-h-9")}>
            {t(screen.other[1], locale)}
          </A>
        </p>
      )}
    </>
  );
}

/** Asks for another code, once the last one has had its minute. */
function Resend({ email, first }: { email: string; first: number }) {
  const [wait, setWait] = useState(first);
  const [said, setSaid] = useState("");
  const [busy, start] = useTransition();
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const resend = () =>
    start(async () => {
      const form = new FormData();
      form.set("email", email);
      const reply: Reply = await resendClinicSignupOtp(form).catch(() => ({
        error: "انقطع الاتصال. حاول مرة أخرى.",
      }));
      setSaid(reply?.error ?? "أرسلنا كودًا جديدًا إلى بريدك.");
      setWait(reply?.retryAfter ?? 0);
    });

  return (
    <div className="mt-5">
      <button
        type="button"
        disabled={wait > 0 || busy}
        onClick={resend}
        className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-4 disabled:text-muted-foreground disabled:no-underline"
      >
        {wait > 0
          ? `إرسال كود آخر بعد ${wait.toLocaleString("ar-EG")} ثانية`
          : busy
            ? "لحظة…"
            : "إرسال كود آخر"}
      </button>
      <p role="status">{said}</p>
    </div>
  );
}

export const authFlow = defineDesign<Config>({
  id: "account-screens",
  name: "شاشات الحساب",
  description:
    "الحقول والخطوات ثابتة لأنها مرتبطة بالنظام. يتغير الشكل والصورة والكلام. الشكل الواحد لكل الشاشات أفضل.",
  uses: ["contact"],
  Component: AuthFlow,
  defaults: {
    screen: "login",
    heading: l("", ""),
    text: l("", ""),
    points: [
      { label: l("مواعيدك السابقة والقادمة", "Your past and coming visits") },
      { label: l("تغيير الموعد أو إلغاؤه بنفسك", "Change or cancel a visit yourself") },
      { label: l("سجل زياراتك وباقاتك", "Your visit records and packages") },
    ],
    image: "/landing/hero-suite.jpg",
    showLogo: true,
    showName: true,
    layout: "split",
    flip: false,
    background: { type: "tone", tone: "page" },
    accentColor: null,
    radius: 14,
  },
  variants: [
    { id: "split", name: "النموذج وبجواره صورة", config: {} },
    {
      id: "card",
      name: "بطاقة في المنتصف",
      config: { layout: "card", background: { type: "tone", tone: "gradient-soft" } },
    },
    { id: "photo", name: "بطاقة فوق صورة", config: { layout: "photo" } },
  ],
  fields: [
    {
      type: "select",
      key: "screen",
      label: "الشاشة",
      group: "content",
      options: [
        { value: "login", label: "تسجيل الدخول" },
        { value: "register", label: "حساب جديد" },
        { value: "verify", label: "كود التأكيد" },
        { value: "forgot", label: "نسيت كلمة المرور" },
        { value: "reset", label: "كلمة مرور جديدة" },
      ],
    },
    {
      type: "text",
      key: "heading",
      label: "العنوان",
      description: "اتركه فارغًا ليظهر العنوان المعتاد للشاشة.",
      group: "content",
    },
    {
      type: "text",
      key: "text",
      label: "النص تحته",
      description: "اتركه فارغًا ليظهر النص المعتاد.",
      group: "content",
      multiline: true,
    },
    {
      type: "image",
      key: "image",
      label: "الصورة",
      group: "content",
      when: { key: "layout", in: ["split", "photo"] },
    },
    {
      type: "items",
      key: "points",
      label: "مزايا الحساب فوق الصورة",
      group: "content",
      max: 5,
      itemFields: [{ key: "label", label: "الميزة" }],
      when: { key: "layout", in: ["split"] },
    },
    { type: "boolean", key: "showLogo", label: "شعار العيادة", group: "content" },
    {
      type: "boolean",
      key: "showName",
      label: "اسم العيادة بجوار الشعار",
      description: "أخفِه إذا كان الشعار نفسه يحمل الاسم.",
      group: "content",
    },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "split", label: "بجواره صورة" },
        { value: "card", label: "بطاقة" },
        { value: "photo", label: "فوق صورة" },
      ],
    },
    {
      type: "boolean",
      key: "flip",
      label: "تبديل مكان الصورة والنموذج",
      group: "layout",
      when: { key: "layout", in: ["split"] },
    },
    { type: "background", key: "background", label: "الخلفية", group: "style" },
    { type: "color", key: "accentColor", label: "لون هذه الشاشة", group: "style" },
    {
      type: "number",
      key: "radius",
      label: "استدارة الحواف",
      group: "style",
      min: 0,
      max: 32,
      unit: "px",
      advanced: true,
    },
  ],
});
