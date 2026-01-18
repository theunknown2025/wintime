CREATE TABLE public.redactions (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  title character varying(255) NOT NULL,
  content text NOT NULL,
  user_id uuid NOT NULL,
  status character varying(20) NOT NULL DEFAULT 'draft',
  created_at timestamp with time zone DEFAULT NOW(),
  updated_at timestamp with time zone DEFAULT NOW(),
  CONSTRAINT redactions_pkey PRIMARY KEY (id),
  CONSTRAINT redactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  CONSTRAINT redactions_status_check CHECK (status IN ('draft', 'published'))
);

-- Index for faster queries by user_id
CREATE INDEX IF NOT EXISTS idx_redactions_user_id ON public.redactions USING btree (user_id);

-- Index for status filtering
CREATE INDEX IF NOT EXISTS idx_redactions_status ON public.redactions USING btree (status);

-- Trigger for updating the updated_at column
CREATE TRIGGER update_redactions_updated_at
  BEFORE UPDATE ON public.redactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column(); 