import { DurableObject } from "cloudflare:workers";

import { initialize, purge, reserve } from "./limits.js";

export class ContactLimits extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    initialize(ctx.storage.sql);
  }
  async reserve(id, email, ip) {
    const { storage } = this.ctx;
    const wait = reserve(storage.sql, id, email, ip, Date.now());
    if (!wait && (await storage.getAlarm()) === null) {
      await storage.setAlarm(Date.now() + 86_400_000);
    }
    return wait;
  }
  release(id) {
    this.ctx.storage.sql.exec("DELETE FROM sends WHERE id = ?", id);
  }
  async alarm() {
    const { storage } = this.ctx;
    purge(storage.sql, Date.now());
    const [row] = storage.sql.exec("SELECT min(expires) AS next FROM sends");
    if (row.next) {
      await storage.setAlarm(row.next);
    }
  }
}
export { default } from "./index.js";
