-- Set the search path to the dnexforms schema
SET search_path TO dnexforms;

-- Update forms table with new schema columns
-- First check if the columns exist and add them if they don't
DO $$
BEGIN
    -- Add schema_user column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'forms' AND column_name = 'schema_user') THEN
        ALTER TABLE dnexforms.forms ADD COLUMN schema_user JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;

    -- Add schema_non_financial column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'forms' AND column_name = 'schema_non_financial') THEN
        ALTER TABLE dnexforms.forms ADD COLUMN schema_non_financial JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;

    -- Add schema_financial column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'forms' AND column_name = 'schema_financial') THEN
        ALTER TABLE dnexforms.forms ADD COLUMN schema_financial JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;

    -- Add schema_document column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'forms' AND column_name = 'schema_document') THEN
        ALTER TABLE dnexforms.forms ADD COLUMN schema_document JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;

    -- Add schema_approver column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'forms' AND column_name = 'schema_approver') THEN
        ALTER TABLE dnexforms.forms ADD COLUMN schema_approver JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;
END $$;

-- Update submissions table with new data columns
DO $$
BEGIN
    -- Add data_user column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'submissions' AND column_name = 'data_user') THEN
        ALTER TABLE dnexforms.submissions ADD COLUMN data_user JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;

    -- Add data_non_financial column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'submissions' AND column_name = 'data_non_financial') THEN
        ALTER TABLE dnexforms.submissions ADD COLUMN data_non_financial JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;

    -- Add data_financial column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'submissions' AND column_name = 'data_financial') THEN
        ALTER TABLE dnexforms.submissions ADD COLUMN data_financial JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;

    -- Add data_document column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'submissions' AND column_name = 'data_document') THEN
        ALTER TABLE dnexforms.submissions ADD COLUMN data_document JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;

    -- Add data_approver column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'dnexforms' AND table_name = 'submissions' AND column_name = 'data_approver') THEN
        ALTER TABLE dnexforms.submissions ADD COLUMN data_approver JSONB NOT NULL DEFAULT '{}'::jsonb;
    END IF;
END $$;

-- Optional: Add comment about what has been updated
COMMENT ON TABLE dnexforms.forms IS 'Forms table with schema fields for user, non-financial, financial, document and approver sections';
COMMENT ON TABLE dnexforms.submissions IS 'Submissions table with data fields for user, non-financial, financial, document and approver sections'; 