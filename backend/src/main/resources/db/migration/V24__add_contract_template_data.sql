ALTER TABLE employment_contracts
    ADD COLUMN template_data JSONB NOT NULL DEFAULT '{}'::jsonb;
