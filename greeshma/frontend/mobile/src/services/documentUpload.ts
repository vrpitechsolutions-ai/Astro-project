export type AstrologerDocumentType = 'ID_PROOF' | 'CERTIFICATE' | 'DEGREE' | 'PHOTO' | 'OTHER';

export interface UploadDocumentInput {
  apiBaseUrl: string;
  accessToken: string;
  type: AstrologerDocumentType;
  fileUri: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
}

export interface UploadedDocumentRecord {
  id: string;
  type: AstrologerDocumentType;
  url: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note?: string | null;
}

interface PresignResponse {
  provider: 's3' | 'cloudinary';
  method: 'PUT' | 'POST';
  uploadUrl: string;
  fileUrl: string;
  headers?: Record<string, string>;
  formFields?: Record<string, string>;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export async function uploadAstrologerDocument(
  input: UploadDocumentInput,
): Promise<UploadedDocumentRecord> {
  if (!ALLOWED_MIME_TYPES.has(input.mimeType)) {
    throw new Error('Unsupported file type. Allowed: PDF, JPEG, PNG, WEBP.');
  }
  if (input.fileSizeBytes <= 0 || input.fileSizeBytes > MAX_FILE_SIZE_BYTES) {
    throw new Error('File size must be between 1 byte and 10 MB.');
  }

  const base = input.apiBaseUrl.replace(/\/$/, '');

  // 1. Request presigned upload URL from backend
  const presignRes = await fetch(`${base}/api/astrologers/me/documents/presign`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${input.accessToken}`,
    },
    body: JSON.stringify({
      type: input.type,
      fileName: input.fileName,
      mimeType: input.mimeType,
      fileSizeBytes: input.fileSizeBytes,
    }),
  });

  if (!presignRes.ok) {
    const err = await presignRes.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Failed to prepare document upload.');
  }

  const presign = (await presignRes.json()) as PresignResponse;

  // 2. Upload directly to cloud storage (no local server storage)
  if (presign.method === 'PUT') {
    const fileRes = await fetch(input.fileUri);
    const blob = await fileRes.blob();
    const uploadRes = await fetch(presign.uploadUrl, {
      method: 'PUT',
      headers: presign.headers ?? { 'Content-Type': input.mimeType },
      body: blob,
    });
    if (!uploadRes.ok) {
      throw new Error(`Cloud upload failed (${uploadRes.status}).`);
    }
  } else {
    const formData = new FormData();
    if (presign.formFields) {
      for (const [key, value] of Object.entries(presign.formFields)) {
        formData.append(key, value);
      }
    }
    formData.append('file', {
      uri: input.fileUri,
      name: input.fileName,
      type: input.mimeType,
    } as unknown as Blob);

    const uploadRes = await fetch(presign.uploadUrl, {
      method: 'POST',
      body: formData,
    });
    if (!uploadRes.ok) {
      throw new Error(`Cloud upload failed (${uploadRes.status}).`);
    }
  }

  // 3. Confirm and persist document record in backend DB
  const confirmRes = await fetch(`${base}/api/astrologers/me/documents`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${input.accessToken}`,
    },
    body: JSON.stringify({
      type: input.type,
      url: presign.fileUrl,
    }),
  });

  if (!confirmRes.ok) {
    const err = await confirmRes.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Failed to save document record.');
  }

  const data = (await confirmRes.json()) as { document: UploadedDocumentRecord };
  return data.document;
}
