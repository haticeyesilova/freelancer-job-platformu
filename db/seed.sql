INSERT INTO users (name, email, role, skills) VALUES
 ('Acme Ltd', 'client@acme.test', 'client', '{}'),
 ('Elif Demir', 'elif@test.com', 'freelancer', ARRAY['react','nextjs','tailwind']),
 ('Mert Kaya', 'mert@test.com', 'freelancer', ARRAY['node','postgresql','react'])
ON CONFLICT (email) DO NOTHING;

INSERT INTO jobs (client_id, title, description, budget, skills) VALUES
 (1, 'Landing page (Next.js + Tailwind)', 'Tek sayfalık tanıtım sitesi, 2 haftada teslim.', 5000, ARRAY['react','nextjs','tailwind']),
 (1, 'REST API + Postgres', 'CRUD + auth + filtreleme endpointleri.', 12000, ARRAY['node','postgresql']),
 (1, 'Admin paneli (Ant Design)', 'Table + Steps + Dashboard ekranları.', 15000, ARRAY['react','nextjs','postgresql']);

INSERT INTO proposals (job_id, freelancer_id, price, cover_letter) VALUES
 (1, 2, 4500, 'Benzer 3 landing page yaptım, Figma çıktısından 7 günde piksel piksel teslim ederim...'),
 (1, 3, 4800, 'Next.js App Router ve Tailwind konusunda 2 yıl deneyimim var, SEO dahil teslim ederim...')
ON CONFLICT (job_id, freelancer_id) DO NOTHING;
