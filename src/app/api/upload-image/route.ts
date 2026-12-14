import { NextResponse } from 'next/server';
import { uploadFileToImageKit } from '@/lib/imagekit';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ success: false, message: 'No file provided' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileName = `amazon_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

    const result = await uploadFileToImageKit({
      fileBuffer: buffer,
      fileName,
      folder: '/amazon-orders',
    });

    if (!result.success || !result.url) {
      return NextResponse.json(
        { success: false, message: result.message || 'ImageKit upload failed' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, url: result.url });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Upload failed' },
      { status: 500 }
    );
  }
}
