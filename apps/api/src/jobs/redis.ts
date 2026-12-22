import { Redis } from "ioredis";

/** Everything of ours in Redis starts with this. Environments (and test runs) that
 *  share one Redis need different ones, or they would run each other's jobs. */
export const redisPrefix = () => process.env.REDIS_PREFIX || "clinica";

/** For adding jobs: fails at once when Redis is down, so a webhook can say so. */
export const producerConnection = () =>
  new Redis(process.env.REDIS_URL!, { enableOfflineQueue: false, maxRetriesPerRequest: 1 });

/** For workers: waits for Redis to come back. */
export const workerConnection = () =>
  new Redis(process.env.REDIS_URL!, { maxRetriesPerRequest: null });

/** Logs an outage once, not on every reconnection attempt. */
export function onceUntilReady(connection: Redis, log: (reason: string) => void) {
  let down = false;
  connection.on("ready", () => (down = false));
  return (error: Error) => {
    if (down) return;
    down = connection.status !== "ready";
    log(error.message || error.name);
  };
}
