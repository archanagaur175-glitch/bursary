import { z } from "zod";

/**
 * Zod probes `Function("")` to decide whether it may compile schemas into
 * generated functions. A strict Content-Security-Policy blocks that probe,
 * and Chrome reports it as an eval violation even though Zod falls back
 * safely. Turning the JIT off globally keeps the browser console clean so a
 * real violation stands out (P4-T05).
 *
 * Every schema module imports `z` from here, not from `zod`, so the setting is
 * applied before the first schema is constructed. Zod keeps that setting on
 * `globalThis`, so one call covers every copy in a bundle.
 */
z.config({ jitless: true });

export { z };
