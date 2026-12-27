-- When the client last edited the project brief (description and main question) while it runs. Shown on the project.
ALTER TABLE products ADD COLUMN brief_edited_at TEXT;
