-- REVIEW ONLY: apply with approved Inbox release, not on the shared preview DB.
-- Soft removal: preserve delivery keys, messages, feedback and achievement history.
alter table public.member_notifications add column dismissed_at timestamptz;
grant update(dismissed_at) on public.member_notifications to authenticated;
create index member_notifications_visible_inbox on public.member_notifications(user_id,created_at desc,id desc) where dismissed_at is null;
-- The existing owner-scoped select/update RLS policies continue to apply.
-- No delete privilege or broad policy is granted.
-- Verify in an isolated database before applying: member A cannot dismiss member B's row;
-- own dismissal sets dismissed_at and read_at; inbox query hides it, thread query still returns it;
-- duplicate event_key upsert keeps dismissed_at; no DELETE grant; read-all affects only actor rows.
