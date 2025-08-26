-- Create user_profiles table in the dnexforms schema
CREATE TABLE IF NOT EXISTS dnexforms.user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES dnexforms.users(id),
    first_name TEXT,
    last_name TEXT,
    full_name TEXT,
    company TEXT,
    department TEXT,
    unit TEXT,
    designation TEXT,
    phone TEXT,
    email_alt TEXT,
    address TEXT,
    photo_image TEXT,
    embedded_vector VECTOR,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add index on user_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON dnexforms.user_profiles(user_id);

-- Add function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION dnexforms.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at on row change
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON dnexforms.user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON dnexforms.user_profiles
FOR EACH ROW
EXECUTE FUNCTION dnexforms.update_updated_at_column();

-- Set up a computed column for full_name that concatenates first_name and last_name
CREATE OR REPLACE FUNCTION dnexforms.update_full_name()
RETURNS TRIGGER AS $$
BEGIN
    NEW.full_name = concat_ws(' ', NEW.first_name, NEW.last_name);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update full_name when first_name or last_name changes
DROP TRIGGER IF EXISTS update_user_profiles_full_name ON dnexforms.user_profiles;
CREATE TRIGGER update_user_profiles_full_name
BEFORE INSERT OR UPDATE OF first_name, last_name ON dnexforms.user_profiles
FOR EACH ROW
EXECUTE FUNCTION dnexforms.update_full_name(); 