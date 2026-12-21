import { NextRequest, NextResponse } from 'next/server';
import { fetchTemplatePhotos } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';

/** A photo that came with the website template of the host being visited. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slot: string }> }) {
  const { slot } = await params;
  if (slot !== 'hero' && slot !== 'detail') return new NextResponse(null, { status: 404 });

  let photo: string | undefined;
  try {
    photo = (await fetchTemplatePhotos(await resolveUpstreamFromHeaders(req.headers)))[slot];
  } catch {
    return new NextResponse(null, { status: 503 });
  }
  if (!photo) return new NextResponse(null, { status: 404 });

  return new NextResponse(Buffer.from(photo.slice(photo.indexOf(',') + 1), 'base64'), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300' },
  });
}
