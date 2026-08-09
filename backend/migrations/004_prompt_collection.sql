-- Placeholder content model for "Master Prompt Collection" (CLAUDE.md open question #3,
-- not yet confirmed with owner). One item = one prompt entry; category is a free-text
-- grouping field. Revisit this shape once the real content type is confirmed.
CREATE TABLE prompt_collection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
