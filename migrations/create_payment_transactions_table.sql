-- Create payment_transactions table for detailed Payzone transaction tracking
-- This table stores complete payment transaction details from Payzone

CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    demande_id UUID NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
    transaction_id VARCHAR(255) UNIQUE NOT NULL, -- Payzone transaction ID
    payzone_order_id VARCHAR(255) NOT NULL, -- Our order ID sent to Payzone
    amount DECIMAL(10,2) NOT NULL, -- Payment amount
    currency VARCHAR(3) DEFAULT 'MAD' NOT NULL, -- Currency code
    status VARCHAR(50) DEFAULT 'pending' NOT NULL, -- pending, completed, failed, cancelled, refunded
    payment_method VARCHAR(50) DEFAULT 'card' NOT NULL, -- card, transfer, etc.
    customer_name VARCHAR(255) NOT NULL, -- Customer name
    customer_email VARCHAR(255) NOT NULL, -- Customer email
    payzone_response JSONB, -- Full Payzone response for debugging
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_payment_transactions_demande_id ON payment_transactions(demande_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_transaction_id ON payment_transactions(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_created_at ON payment_transactions(created_at);

-- Add constraints
ALTER TABLE payment_transactions 
ADD CONSTRAINT chk_payment_status 
CHECK (status IN ('pending', 'completed', 'failed', 'cancelled', 'refunded'));

ALTER TABLE payment_transactions 
ADD CONSTRAINT chk_payment_amount 
CHECK (amount > 0);

-- Add comments for documentation
COMMENT ON TABLE payment_transactions IS 'Detailed payment transaction records from Payzone gateway';
COMMENT ON COLUMN payment_transactions.transaction_id IS 'Unique transaction ID from Payzone';
COMMENT ON COLUMN payment_transactions.payzone_order_id IS 'Order ID we sent to Payzone (usually demande_id + timestamp)';
COMMENT ON COLUMN payment_transactions.status IS 'Payment status: pending, completed, failed, cancelled, refunded';
COMMENT ON COLUMN payment_transactions.payzone_response IS 'Full JSON response from Payzone for debugging';

-- Function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_payment_transactions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_payment_transactions_updated_at_trigger ON payment_transactions;
CREATE TRIGGER update_payment_transactions_updated_at_trigger
    BEFORE UPDATE ON payment_transactions
    FOR EACH ROW
    EXECUTE FUNCTION update_payment_transactions_updated_at();

-- Insert sample data for testing (optional - remove in production)
/*
INSERT INTO payment_transactions (
    demande_id, 
    transaction_id, 
    payzone_order_id, 
    amount, 
    customer_name, 
    customer_email, 
    status
) VALUES (
    (SELECT id FROM demandes LIMIT 1), -- Use first demande for testing
    'TXN_' || to_char(now(), 'YYYYMMDD_HH24MISS'),
    'ORDER_' || to_char(now(), 'YYYYMMDD_HH24MISS'),
    5400.00,
    'Test Customer',
    'test@example.com',
    'pending'
) ON CONFLICT (transaction_id) DO NOTHING;
*/
