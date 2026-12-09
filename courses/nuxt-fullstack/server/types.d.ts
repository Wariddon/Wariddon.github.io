import type { SessionUser } from "./utils/session";

// บอก TypeScript ว่า event.context.user มีชนิดอะไร
declare module "h3" {
  interface H3EventContext {
    user?: SessionUser | null;
  }
}

export {};
