"use client";

import { createAuthClient } from "better-auth/react";

/**
 * The browser side of the same instance. No `baseURL` is passed: the client
 * talks to whatever origin served the page, so a phone on the LAN and a
 * deployment both work without configuration.
 */
export const authClient = createAuthClient();
