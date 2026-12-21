// Core modules marked `import "#server-only"` resolve here in a browser bundle,
// and Next.js fails the build on this import — so secrets and Prisma can't leak
// into client code. Node (Nest, scripts, tests) resolves to an empty file.
import "server-only";
