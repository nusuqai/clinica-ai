import { z } from "zod";

// Everything the API needs to boot. Checked once at start-up so a missing value
// stops the deploy instead of failing on a patient's first message.
const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DATABASE_URL: z.string().min(1),
    /** Session connection (not the transaction pooler): realtime LISTENs on it. */
    DIRECT_URL: z.url(),
    /** clinic-url.ts resolves the tenant from it; same value as the web app. */
    NEXT_PUBLIC_ROOT_DOMAIN: z.string().min(1),
    /** Root-domain links in emails. */
    APP_URL: z.url(),
    /** Sign-up codes and password links. Only development may skip sending them. */
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().optional(),
    /** Who hears about platform problems; every platform admin unless set. */
    PLATFORM_ALERT_EMAIL: z.string().optional(),
    /** While the web app is on Vercel: a new clinic's address is registered there. */
    VERCEL_API_TOKEN: z.string().optional(),
    VERCEL_PROJECT_ID: z.string().optional(),
    VERCEL_TEAM_ID: z.string().optional(),
    /** Where clinic logos are served from (docs/storage.md). */
    CLINIC_ASSETS_PUBLIC_URL: z.string().optional(),
    /** Background jobs (docs/jobs.md). */
    REDIS_URL: z.url({ protocol: /^rediss?$/ }),
    REDIS_PREFIX: z
      .string()
      .regex(/^[\w-]*$/)
      .optional(),
    /** "false": this server takes webhooks and requests but runs no jobs. */
    JOBS_ENABLED: z.enum(["true", "false"]).default("true"),
    OPENAI_API_KEY: z.string().min(1),
    /** Reads the clinics' WhatsApp access tokens. */
    WHATSAPP_TOKEN_ENC_KEY: z.string().min(1),
    /** Voice notes and photos (docs/storage.md). */
    S3_ENDPOINT: z.url(),
    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
    /** Only for clinics on WhatsApp Web numbers. */
    EVOLUTION_API_URL: z.string().optional(),
    EVOLUTION_API_KEY: z.string().optional(),
    /** Where Evolution posts events, when it can't reach APP_URL (local Docker). */
    EVOLUTION_WEBHOOK_BASE_URL: z.string().optional(),
  })
  .refine((env) => env.NODE_ENV !== "production" || env.RESEND_API_KEY, {
    path: ["RESEND_API_KEY"],
    message: "required in production",
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (parsed.success) return parsed.data;
  // Names and reasons only — never the values, which are secrets.
  const problems = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
  throw new Error(`Invalid environment:\n${problems.join("\n")}`);
}
