import { WorkOS } from "@workos-inc/node";

import { env } from "./env";

export const workos = new WorkOS(env.WORKOS_API_KEY);
workos.userManagement.clientId = env.WORKOS_CLIENT_ID;
