-- Temel kullanıcılar (idempotent).
-- İlanlar db/jobs.seed.json üzerinden scripts/seed-jobs.mjs ile eklenir.
INSERT INTO users (name, email, role, skills) VALUES
  ('Acme Ltd', 'client@acme.test', 'client', '{}'),
  ('Elif Demir', 'elif@test.com', 'freelancer', ARRAY['react','nextjs','tailwind']),
  ('Mert Kaya', 'mert@test.com', 'freelancer', ARRAY['node','postgresql','react'])
ON CONFLICT (email) DO NOTHING;
