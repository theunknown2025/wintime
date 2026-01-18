-- Create creation_notifications table
CREATE TABLE IF NOT EXISTS creation_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    demande_id UUID NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL DEFAULT 'creation_completed',
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_creation_notifications_user_id ON creation_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_creation_notifications_demande_id ON creation_notifications(demande_id);
CREATE INDEX IF NOT EXISTS idx_creation_notifications_type ON creation_notifications(type);
CREATE INDEX IF NOT EXISTS idx_creation_notifications_is_read ON creation_notifications(is_read);

-- Add RLS policies
ALTER TABLE creation_notifications ENABLE ROW LEVEL SECURITY;

-- Users can only see their own notifications
CREATE POLICY "Users can view their own notifications" ON creation_notifications
    FOR SELECT USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update their own notifications" ON creation_notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- Only authenticated users (admins) can insert notifications
CREATE POLICY "Authenticated users can insert notifications" ON creation_notifications
    FOR INSERT WITH CHECK (auth.role() = 'authenticated'); 