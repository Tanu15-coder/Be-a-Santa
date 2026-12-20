-- Be a Santa · PostgreSQL schema
-- Needs PostgreSQL 13+ (gen_random_uuid is built in)

-- Accounts: orphanage managers and admins
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'org' CHECK (role IN ('org','admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Registered children's homes (one per org account)
CREATE TABLE IF NOT EXISTS organizations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  reg_number    TEXT,                       -- JJ Act / CCI registration
  city          TEXT NOT NULL,
  state         TEXT NOT NULL,
  contact       TEXT NOT NULL,
  children      INT  NOT NULL CHECK (children > 0),
  urgency       INT  NOT NULL DEFAULT 3 CHECK (urgency BETWEEN 1 AND 5),
  story         TEXT NOT NULL,
  kid_note      TEXT,
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  last_round    INT,                        -- round number this home last received; NULL = never
  ai_score      NUMERIC(4,1),               -- Claude's 0-10 hardship reading of story + photos
  ai_reason     TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS needs (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id    UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  item      TEXT NOT NULL,
  category  TEXT NOT NULL CHECK (category IN ('basic','extra')),
  cost      INT  NOT NULL CHECK (cost > 0),          -- rupees
  funded    INT  NOT NULL DEFAULT 0 CHECK (funded >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS needs_org_idx ON needs(org_id);

CREATE TABLE IF NOT EXISTS media (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id    UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  kind      TEXT NOT NULL CHECK (kind IN ('image','video')),
  path      TEXT NOT NULL,
  mime      TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The single shared Santa gift card (one row, id = 1)
CREATE TABLE IF NOT EXISTS gift_card (
  id        INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  balance   INT NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO gift_card (id, balance) VALUES (1, 0) ON CONFLICT DO NOTHING;

-- Donations: created as 'created', moved to 'paid' only by the verified payment webhook
CREATE TABLE IF NOT EXISTS donations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_name    TEXT,
  donor_email   TEXT,
  message       TEXT,
  amount        INT NOT NULL CHECK (amount >= 10),
  status        TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created','paid','failed')),
  gateway_order TEXT UNIQUE,
  gateway_payment TEXT,
  card_code     TEXT NOT NULL,                     -- donor's personal SANTA-XXXX code
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at       TIMESTAMPTZ
);

-- Each released ₹10,000 round
CREATE TABLE IF NOT EXISTS rounds (
  no          SERIAL PRIMARY KEY,
  amount      INT NOT NULL,
  released_by UUID REFERENCES users(id),
  released_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- What each round paid for (one row per need item funded)
CREATE TABLE IF NOT EXISTS allocations (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_no INT  NOT NULL REFERENCES rounds(no),
  org_id   UUID NOT NULL REFERENCES organizations(id),
  need_id  UUID NOT NULL REFERENCES needs(id),
  amount   INT  NOT NULL CHECK (amount > 0)
);
CREATE INDEX IF NOT EXISTS alloc_round_idx ON allocations(round_no);
