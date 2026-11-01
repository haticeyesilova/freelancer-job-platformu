CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  email       VARCHAR(180) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL DEFAULT '',
  role        VARCHAR(20) NOT NULL CHECK (role IN ('client', 'freelancer')),
  skills      TEXT[] NOT NULL DEFAULT '{}',
  rating      NUMERIC(2,1) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  -- Kullanıcının kendi kurguladığı profil alanları
  headline        VARCHAR(160) NOT NULL DEFAULT '',
  bio             TEXT NOT NULL DEFAULT '',
  location        VARCHAR(120) NOT NULL DEFAULT '',
  hourly_rate     NUMERIC(10,2),
  experience_years INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0 AND experience_years <= 70),
  availability    VARCHAR(80) NOT NULL DEFAULT 'Müsait',
  website         VARCHAR(200) NOT NULL DEFAULT '',
  portfolio_url   VARCHAR(300) NOT NULL DEFAULT '',
  languages       TEXT[] NOT NULL DEFAULT '{}',
  education       TEXT[] NOT NULL DEFAULT '{}',
  experience      TEXT[] NOT NULL DEFAULT '{}',
  custom_sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  accent          VARCHAR(20) NOT NULL DEFAULT 'emerald',
  avatar_url      TEXT NOT NULL DEFAULT '',
  profile_public  BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS jobs (
  id          SERIAL PRIMARY KEY,
  client_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  budget      NUMERIC(12,2) NOT NULL CHECK (budget > 0),
  skills      TEXT[] NOT NULL DEFAULT '{}',
  status      VARCHAR(20) NOT NULL DEFAULT 'open'
              CHECK (status IN ('open', 'assigned', 'closed')),
  location    VARCHAR(120) NOT NULL DEFAULT 'Remote',
  schedule    VARCHAR(40)  NOT NULL DEFAULT 'Full-time',
  employment_type VARCHAR(40) NOT NULL DEFAULT 'Full day',
  work_style  VARCHAR(40)  NOT NULL DEFAULT 'Remote',
  experience_level VARCHAR(20) NOT NULL DEFAULT 'Mid',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS proposals (
  id            SERIAL PRIMARY KEY,
  job_id        INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  freelancer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  price         NUMERIC(12,2) NOT NULL CHECK (price > 0),
  cover_letter  TEXT NOT NULL CHECK (char_length(cover_letter) >= 20),
  status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, freelancer_id)
);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_skills ON jobs USING GIN (skills);
CREATE INDEX IF NOT EXISTS idx_jobs_budget ON jobs(budget);
CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_filters ON jobs(location, schedule, employment_type, work_style);
CREATE INDEX IF NOT EXISTS idx_proposals_job ON proposals(job_id);
-- NOT: idx_jobs_title_unique migrate.mjs içinde eklenir (önce tekilleştirme yapılır)

-- Bonus: reviews (puan + yorum, 10.2)
CREATE TABLE IF NOT EXISTS reviews (
  id          SERIAL PRIMARY KEY,
  job_id      INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  reviewer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stars       INTEGER NOT NULL CHECK (stars >= 1 AND stars <= 5),
  comment     TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
