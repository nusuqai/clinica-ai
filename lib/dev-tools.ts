/**
 * Testing tools (e.g. "clear AI context" in the inbox). On only where
 * NEXT_PUBLIC_DEV_TOOLS=true: local, or a deployment made for testing. Never
 * set it on the live clinics' deployment.
 *
 * NEXT_PUBLIC_ values are written into the browser code at build time, so
 * changing it needs a new build (or a dev server restart).
 */
export const DEV_TOOLS_ENABLED = process.env.NEXT_PUBLIC_DEV_TOOLS === "true";
