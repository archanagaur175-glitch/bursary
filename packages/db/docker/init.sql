-- Extensions required by the Bursary schema.
-- The pgvector/pgvector image already ships both extension files.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS vector;
