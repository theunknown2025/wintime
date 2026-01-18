-- Create SARLAU Gerance tables and storage buckets

-- Create the main sarlau_gerance_associe table
CREATE TABLE IF NOT EXISTS public.sarlau_gerance_associe (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    demande_id UUID NOT NULL REFERENCES public.demandes(id) ON DELETE CASCADE,
    has_gerants_non_associes BOOLEAN NOT NULL DEFAULT false,
    nombre_gerants INTEGER NOT NULL DEFAULT 0,
    type_gerance VARCHAR(20) CHECK (type_gerance IN ('conjointe', 'disjointe')) NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create the sarlau_gerance_gerants table for individual gerants
CREATE TABLE IF NOT EXISTS public.sarlau_gerance_gerants (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sarlau_gerance_id UUID NOT NULL REFERENCES public.sarlau_gerance_associe(id) ON DELETE CASCADE,
    nom VARCHAR(255) NOT NULL,
    prenom VARCHAR(255) NOT NULL,
    nationalite VARCHAR(100) NOT NULL,
    date_naissance DATE NOT NULL,
    lieu_naissance VARCHAR(255) NOT NULL,
    type_identite VARCHAR(20) NOT NULL CHECK (type_identite IN ('cin', 'carte_sejour', 'passeport')),
    numero_identite VARCHAR(50) NOT NULL,
    date_validite DATE NOT NULL,
    adresse_postale TEXT NOT NULL,
    piece_identite_url TEXT NULL,
    justificatif_domicile_url TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_sarlau_gerance_associe_demande_id ON public.sarlau_gerance_associe(demande_id);
CREATE INDEX IF NOT EXISTS idx_sarlau_gerance_gerants_sarlau_gerance_id ON public.sarlau_gerance_gerants(sarlau_gerance_id);

-- Create storage buckets for SARLAU files (you'll need to run these in the Supabase dashboard SQL editor)
INSERT INTO storage.buckets (id, name, public) 
VALUES 
    ('sarlau-gerance-identity', 'sarlau-gerance-identity', true),
    ('sarlau-gerance-adress', 'sarlau-gerance-adress', true)
ON CONFLICT (id) DO NOTHING;

-- Set up RLS (Row Level Security) policies
ALTER TABLE public.sarlau_gerance_associe ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sarlau_gerance_gerants ENABLE ROW LEVEL SECURITY;

-- Policy for sarlau_gerance_associe table
CREATE POLICY "Users can only access their own SARLAU gerance records" ON public.sarlau_gerance_associe
    FOR ALL USING (
        demande_id IN (
            SELECT id FROM public.demandes 
            WHERE user_id = auth.uid()
        )
    );

-- Policy for sarlau_gerance_gerants table
CREATE POLICY "Users can only access their own SARLAU gerance gerants" ON public.sarlau_gerance_gerants
    FOR ALL USING (
        sarlau_gerance_id IN (
            SELECT id FROM public.sarlau_gerance_associe 
            WHERE demande_id IN (
                SELECT id FROM public.demandes 
                WHERE user_id = auth.uid()
            )
        )
    );

-- Storage bucket policies for identity documents
CREATE POLICY "Users can upload identity files to sarlau-gerance-identity bucket" 
ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'sarlau-gerance-identity');

CREATE POLICY "Users can view identity files in sarlau-gerance-identity bucket" 
ON storage.objects FOR SELECT USING (bucket_id = 'sarlau-gerance-identity');

CREATE POLICY "Users can update identity files in sarlau-gerance-identity bucket" 
ON storage.objects FOR UPDATE USING (bucket_id = 'sarlau-gerance-identity');

CREATE POLICY "Users can delete identity files in sarlau-gerance-identity bucket" 
ON storage.objects FOR DELETE USING (bucket_id = 'sarlau-gerance-identity');

-- Storage bucket policies for address documents
CREATE POLICY "Users can upload address files to sarlau-gerance-adress bucket" 
ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'sarlau-gerance-adress');

CREATE POLICY "Users can view address files in sarlau-gerance-adress bucket" 
ON storage.objects FOR SELECT USING (bucket_id = 'sarlau-gerance-adress');

CREATE POLICY "Users can update address files in sarlau-gerance-adress bucket" 
ON storage.objects FOR UPDATE USING (bucket_id = 'sarlau-gerance-adress');

CREATE POLICY "Users can delete address files in sarlau-gerance-adress bucket" 
ON storage.objects FOR DELETE USING (bucket_id = 'sarlau-gerance-adress'); 