CREATE EXTENSION IF NOT EXISTS vector;
ALTER TABLE fragmentos ADD COLUMN IF NOT EXISTS embedding vector(384);
CREATE INDEX IF NOT EXISTS fragmentos_embedding
    ON fragmentos USING hnsw (embedding vector_cosine_ops);
