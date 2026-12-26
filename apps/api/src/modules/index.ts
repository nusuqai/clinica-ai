import { AiAgentModule } from "./ai-agent/ai-agent.module";
import { AuthModule } from "./auth/auth.module";
import { CatalogModule } from "./catalog/catalog.module";
import { HealthModule } from "./health/health.module";
import { InboxModule } from "./inbox/inbox.module";
import { JobsModule } from "./jobs/jobs.module";
import { QuickRepliesModule } from "./quick-replies/quick-replies.module";
import { TeamModule } from "./team/team.module";
import { WebhooksModule } from "./webhooks/webhooks.module";

/** One module per area of the product. A new one is added here. */
export const FEATURE_MODULES = [
  AuthModule,
  HealthModule,
  TeamModule,
  CatalogModule,
  InboxModule,
  QuickRepliesModule,
  AiAgentModule,
  WebhooksModule,
  JobsModule,
];
