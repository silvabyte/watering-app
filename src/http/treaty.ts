import { edenTreaty } from "@elysiajs/eden";

import type { App } from "./app";

export function createApiClient(baseUrl: string) {
  return edenTreaty<App>(baseUrl);
}
