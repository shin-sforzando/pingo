/**
 * Application logger shared by server and client code.
 *
 * Call sites depend only on the `Logger` interface so that issue #91 can swap
 * this console-backed implementation for Pino + Cloud Logging without touching
 * them. This is the only module allowed to call `console.*` (enforced by Biome).
 *
 * Never put secrets or personal data in `context`: signed image URLs, whole
 * player boards, raw API responses or raw Firestore documents. IDs are fine.
 */

export type LogContext = Record<string, unknown>;

export interface Logger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, context?: LogContext & { error?: unknown }): void;
}

// Debug output is development noise and can expose internals in production.
// Next.js inlines NODE_ENV into client bundles, so this gates both sides.
const isDebugEnabled = process.env.NODE_ENV !== "production";

// Omitting an absent context keeps console output identical to a bare message
function withContext(message: string, context?: LogContext): unknown[] {
  return context === undefined ? [message] : [message, context];
}

export const logger: Logger = {
  debug(message, context) {
    if (!isDebugEnabled) {
      return;
    }
    // console.log rather than console.debug: Chrome hides console.debug by
    // default, which would silently drop the existing development logs
    console.log(...withContext(message, context));
  },
  info(message, context) {
    console.info(...withContext(message, context));
  },
  warn(message, context) {
    console.warn(...withContext(message, context));
  },
  error(message, context) {
    console.error(...withContext(message, context));
  },
};
