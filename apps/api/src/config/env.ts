import { z } from "zod";

// Everything the API needs to boot. Checked once at start-up so a missing value
// stops the deploy instead of failing on a patient's first request. Feature keys
// (OpenAI, Evolution…) join this list as their modules move here.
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
