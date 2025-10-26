-- Create the files table
CREATE TABLE files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  size BIGINT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE files ENABLE ROW LEVEL SECURITY;

-- Create policies for the files table
CREATE POLICY "Allow select for owner" ON files FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Allow insert for owner" ON files FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow delete for owner" ON files FOR DELETE USING (auth.uid() = user_id);

-- Create a storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('user_files', 'user_files', FALSE);

-- Create policies for the storage bucket
CREATE POLICY "Allow select for owner" ON storage.objects FOR SELECT USING (bucket_id = 'user_files' AND auth.uid() = (storage.foldername(name))[1]::uuid);
CREATE POLICY "Allow insert for owner" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'user_files' AND auth.uid() = (storage.foldername(name))[1]::uuid);
CREATE POLICY "Allow delete for owner" ON storage.objects FOR DELETE USING (bucket_id = 'user_files' AND auth.uid() = (storage.foldername(name))[1]::uuid);
