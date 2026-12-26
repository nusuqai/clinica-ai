-- ============================================================================
-- Campaign sender scheduler — Supabase pg_cron + pg_net
-- ============================================================================
--
-- Run ONCE per environment in the Supabase SQL editor (or psql), AFTER the
-- 20261224000001_whatsapp_campaigns migration. Not a Prisma migration: it reads
-- the app URL + CRON_SECRET from Supabase Vault.
--
-- Every 10s, IF a campaign number's next send is due or a scheduled campaign's
-- time has come, POST to /api/cron/campaigns. The `where exists` guard means
-- zero app invocations while no campaign is sending.
-- ----------------------------------------------------------------------------

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Secrets (once; replace the literals, then delete them from your copy):
--   select vault.create_secret('https://YOUR-APP.vercel.app/api/cron/campaigns', 'campaigns_url');
--   (reuses the 'debounce_secret' CRON_SECRET already stored for the debounce job)

select cron.unschedule('campaign-sender')
where exists (select 1 from cron.job where jobname = 'campaign-sender');

select cron.schedule(
  'campaign-sender',
  '10 seconds',
  $$
    select net.http_post(
      url     := (select decrypted_secret from vault.decrypted_secrets where name = 'campaigns_url'),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'debounce_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 60000
    )
    where exists (
      select 1
      from campaign_numbers n
      join campaigns c on c.id = n."campaignId"
      where n.status = 'SENDING' and c.status = 'RUNNING' and n."nextSendAt" <= now()
    )
    or exists (
      select 1 from campaigns
      where status = 'SCHEDULED' and "scheduledAt" <= now()
    );
  $$
);

-- Inspect / stop:
--   select * from cron.job_run_details where jobid = (select jobid from cron.job where jobname='campaign-sender') order by start_time desc limit 20;
--   select cron.unschedule('campaign-sender');
