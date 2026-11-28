"use client";

import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";

/** Same-origin /api/auth requests; no server configuration or secrets in the client. */
export const authClient = createAuthClient({ plugins: [emailOTPClient()] });
export const { useSession } = authClient;
