-- Премахва IP адресите от историята за профил wellecfx@gmail.com
update audit_logs
set before = nullif(before - 'ip', '{}'::jsonb), after = nullif(after - 'ip', '{}'::jsonb)
where lower(actor_email) = 'wellecfx@gmail.com' and (before ? 'ip' or after ? 'ip');
