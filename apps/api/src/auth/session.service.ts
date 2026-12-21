import { Injectable } from "@nestjs/common";
import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import type { Request, Response } from "express";

export interface SessionUser {
  id: string;
  email: string;
}

/** Who is signed in. Abstract so phase 4 can swap Supabase for our own sessions
 *  (and tests can sign anyone in) without touching the guard. */
export abstract class SessionService {
  abstract verify(req: Request, res: Response): Promise<SessionUser | null>;
}

/** supabase-js builds a Realtime client eagerly and throws on Node 20, which has no
 *  global WebSocket. The API never opens a Realtime channel, so this is unused. */
class NoRealtime {
  constructor() {
    throw new Error("Supabase Realtime is not used by the API");
  }
}

/** Reads the same Supabase cookies the web app sets. */
@Injectable()
export class SupabaseSessionService extends SessionService {
  async verify(req: Request, res: Response): Promise<SessionUser | null> {
    const cookies = parseCookieHeader(req.headers.cookie ?? "").map(({ name, value }) => ({
      name,
      value: value ?? "",
    }));
    // No auth cookie: a guest. Skip the round trip to Supabase.
    if (!cookies.some((c) => c.name.startsWith("sb-"))) return null;

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        realtime: { transport: NoRealtime as unknown as typeof WebSocket },
        cookies: {
          getAll: () => cookies,
          // An expired token is refreshed during getUser; pass the new cookies on.
          setAll: (updated) => {
            for (const { name, value, options } of updated) {
              res.append("Set-Cookie", serializeCookieHeader(name, value, options));
            }
          },
        },
      }
    );
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ? { id: user.id, email: user.email ?? "" } : null;
  }
}
