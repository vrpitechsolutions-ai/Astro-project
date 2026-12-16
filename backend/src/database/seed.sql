-- Development/testing seed data only. Run AFTER tables.sql in a new test database.
-- Test users cannot log in until password_hash is replaced by a real bcrypt hash.
-- Never use these example accounts in production.
BEGIN;

INSERT INTO public.roles (id, name) VALUES
    (1, 'USER'), (2, 'ASTROLOGER'), (3, 'ADMIN')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.users (name, email, password_hash, role_id)
SELECT 'Test User', 'test.user@astroconnect.example', 'TEST_ONLY_NOT_A_REAL_PASSWORD_HASH', r.id
FROM public.roles r WHERE r.name = 'USER'
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.users (name, email, password_hash, role_id)
SELECT 'Test Astrologer', 'test.astrologer@astroconnect.example', 'TEST_ONLY_NOT_A_REAL_PASSWORD_HASH', r.id
FROM public.roles r WHERE r.name = 'ASTROLOGER'
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.users (name, email, password_hash, role_id)
SELECT 'Test Admin', 'test.admin@astroconnect.example', 'TEST_ONLY_NOT_A_REAL_PASSWORD_HASH', r.id
FROM public.roles r WHERE r.name = 'ADMIN'
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.astrologers (user_id, specialization, experience_years, bio, consultation_fee, is_verified)
SELECT id, 'Vedic Astrology', 3, 'Test astrologer profile', 10.00, true
FROM public.users WHERE email = 'test.astrologer@astroconnect.example'
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.admins (user_id)
SELECT id FROM public.users WHERE email = 'test.admin@astroconnect.example'
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.wallets (user_id, balance)
SELECT id, 100.00 FROM public.users WHERE email = 'test.user@astroconnect.example'
ON CONFLICT (user_id) DO NOTHING;

-- Align role identity sequence after explicit IDs (also safe when other IDs exist).
SELECT setval(pg_get_serial_sequence('public.roles', 'id'),
              COALESCE((SELECT MAX(id) FROM public.roles), 1), true);
COMMIT;
