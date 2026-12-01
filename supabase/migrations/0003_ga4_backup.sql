-- Ledger за резервния сървърен запис на покупка към Google Analytics 4 (Measurement Protocol)
alter table orders add column if not exists ga4_sent_at timestamptz;
