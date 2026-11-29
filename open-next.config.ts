import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";

/**
 * Production on Cloudflare Workers:
 * - Rendered menu pages live in R2 (incremental cache), served from the edge.
 * - revalidateTag("menu:{slug}") is stored in D1, so an owner's edit invalidates the page globally.
 * - Background ISR refresh goes through a Durable Object queue.
 */
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  tagCache: d1NextTagCache,
  queue: doQueue,
});
