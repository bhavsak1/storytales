-- Local test data only. Never runs against production.
-- Test parent: parent@test.local / test-password-123
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated', 'parent@test.local',
  crypt('test-password-123', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"full_name":"Test Parent"}',
  now(), now(), '', '', '', ''
) on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
values (
  gen_random_uuid(), '11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"parent@test.local"}', 'email', now(), now(), now()
) on conflict do nothing;

-- Second parent, used by tests to prove one parent can't see another's books.
-- other@test.local / test-password-123
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '22222222-2222-2222-2222-222222222222',
  'authenticated', 'authenticated', 'other@test.local',
  crypt('test-password-123', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"full_name":"Other Parent"}',
  now(), now(), '', '', '', ''
) on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
values (
  gen_random_uuid(), '22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222',
  '{"sub":"22222222-2222-2222-2222-222222222222","email":"other@test.local"}', 'email', now(), now(), now()
) on conflict do nothing;

-- S12: local TEST prices so the US/UK flow can be tried. Not real prices: the
-- owner sets production amounts in the prices table. EUR stays "coming soon"
-- locally, so tests also cover the fall back to ₹.
update public.prices set amount_minor = 1000, coming_soon = false
  where product = 'storybook_digital' and flavour = 'standard' and currency in ('USD', 'GBP');
