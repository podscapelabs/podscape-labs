insert into public.achievement_reward_rules(achievement_key,exp) values
('ledger_ten_species',75),
('ledger_twenty_species',100),
('ledger_fifty_species',200),
('care_journal',75),
('care_seven_days',125),
('keeper_first_care',25),
('breeding_first',40),
('breeding_five',125),
('keeper_five_enclosures',75),
('collection_seventy_five_species',350),
('collection_one_hundred_species',500)
on conflict(achievement_key) do update set exp=excluded.exp;
