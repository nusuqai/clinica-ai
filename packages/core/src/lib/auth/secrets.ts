import "#server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { OTP_LENGTH } from "../validations/auth";

/** An unguessable token for a cookie or an emailed link. Store only its hash. */
export const newToken = () => randomBytes(32).toString("base64url");

export const newCode = () => String(randomInt(10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");

export const hashSecret = (secret: string) => createHash("sha256").update(secret).digest("hex");
