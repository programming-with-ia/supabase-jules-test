import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import jwt from 'jsonwebtoken'
import { formidable } from 'formidable'
import fs from 'fs'

export async function POST(request: Request) {
  const cookieStore = cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
      },
    }
  );

  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const token = authHeader.split(' ')[1];
  let userId: string;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
    userId = decoded.userId;
  } catch (error) {
    return new NextResponse(JSON.stringify({ error: 'Invalid token' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { data: files, error: filesError } = await supabase
    .from('files')
    .select('size')
    .eq('user_id', userId);

  if (filesError) {
    return new NextResponse(JSON.stringify({ error: filesError.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const totalSize = files.reduce((acc, file) => acc + file.size, 0);

  const form = formidable({});
  const [fields, formFiles] = await form.parse(request as any);

  const file = formFiles.file?.[0];

  if (!file) {
    return new NextResponse(JSON.stringify({ error: 'No file uploaded' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (file.size > 2 * 1024 * 1024) {
    return new NextResponse(JSON.stringify({ error: 'File size must be less than 2MB' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (totalSize + file.size > 10 * 1024 * 1024) {
    return new NextResponse(JSON.stringify({ error: 'Storage limit exceeded' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const fileContent = fs.readFileSync(file.filepath);

  const { data, error } = await supabase.storage
    .from('user_files')
    .upload(`${userId}/${file.originalFilename}`, fileContent, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    return new NextResponse(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  await supabase.from('files').insert([
    {
      user_id: userId,
      name: file.originalFilename,
      size: file.size,
    },
  ]);

  return new NextResponse(JSON.stringify({ message: 'File uploaded successfully' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
