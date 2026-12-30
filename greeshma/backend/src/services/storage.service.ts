import crypto from 'node:crypto';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const PRESIGN_EXPIRES_SECONDS = 300; // 5 minutes

export interface PresignRequest {
  astrologerId: string;
  documentType: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
}

export interface PresignResponse {
  provider: 's3' | 'cloudinary';
  method: 'PUT' | 'POST';
  uploadUrl: string;
  fileUrl: string;
  objectKey: string;
  headers?: Record<string, string>;
  formFields?: Record<string, string>;
  expiresInSeconds: number;
}

function sanitizeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() || 'document';
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
}

function hmacSha256(key: crypto.BinaryLike, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function sha256Hex(data: string): string {
  return crypto.createHash('sha256').update(data, 'utf8').digest('hex');
}

function createS3PresignedPutUrl(params: {
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  objectKey: string;
  mimeType: string;
  expiresInSeconds: number;
}): { uploadUrl: string; fileUrl: string } {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const host = `${params.bucket}.s3.${params.region}.amazonaws.com`;
  const credentialScope = `${dateStamp}/${params.region}/s3/aws4_request`;
  const encodedKey = params.objectKey
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  const queryParams = new URLSearchParams({
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${params.accessKeyId}/${credentialScope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(params.expiresInSeconds),
    'X-Amz-SignedHeaders': 'content-type;host',
  });
  queryParams.sort();

  const canonicalHeaders = `content-type:${params.mimeType}\nhost:${host}\n`;
  const canonicalRequest = [
    'PUT',
    `/${encodedKey}`,
    queryParams.toString(),
    canonicalHeaders,
    'content-type;host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${params.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, params.region);
  const kService = hmacSha256(kRegion, 's3');
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto
    .createHmac('sha256', kSigning)
    .update(stringToSign, 'utf8')
    .digest('hex');

  queryParams.append('X-Amz-Signature', signature);

  const fileUrl = `https://${host}/${encodedKey}`;
  const uploadUrl = `${fileUrl}?${queryParams.toString()}`;
  return { uploadUrl, fileUrl };
}

function parseCloudinaryUrl(cloudinaryUrl: string) {
  const parsed = new URL(cloudinaryUrl);
  if (parsed.protocol !== 'cloudinary:' || !parsed.username || !parsed.password || !parsed.hostname) {
    throw new Error('Invalid CLOUDINARY_URL configuration');
  }
  return {
    apiKey: decodeURIComponent(parsed.username),
    apiSecret: decodeURIComponent(parsed.password),
    cloudName: parsed.hostname,
  };
}

export function validateDocumentUploadRequest(input: PresignRequest): void {
  if (!ALLOWED_MIME_TYPES.has(input.mimeType)) {
    throw new Error('Unsupported file type. Allowed: PDF, JPEG, PNG, WEBP.');
  }
  if (!Number.isFinite(input.fileSizeBytes) || input.fileSizeBytes <= 0) {
    throw new Error('File size must be greater than 0 bytes.');
  }
  if (input.fileSizeBytes > MAX_FILE_SIZE_BYTES) {
    throw new Error('File size exceeds maximum limit of 10 MB.');
  }
}

export function createDocumentPresign(input: PresignRequest): PresignResponse {
  validateDocumentUploadRequest(input);

  const provider = (process.env.STORAGE_PROVIDER || '').toLowerCase();
  const safeName = sanitizeFileName(input.fileName);
  const uniqueId = crypto.randomUUID();
  const objectKey = `astrologers/${input.astrologerId}/documents/${input.documentType}/${uniqueId}-${safeName}`;

  if (provider === 's3') {
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID || '';
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || '';
    const region = process.env.AWS_REGION || 'ap-south-1';
    const bucket = process.env.AWS_S3_BUCKET || '';

    if (!accessKeyId || !secretAccessKey || !bucket) {
      throw new Error('Cloud storage (S3) is not configured.');
    }

    const { uploadUrl, fileUrl } = createS3PresignedPutUrl({
      bucket,
      region,
      accessKeyId,
      secretAccessKey,
      objectKey,
      mimeType: input.mimeType,
      expiresInSeconds: PRESIGN_EXPIRES_SECONDS,
    });

    return {
      provider: 's3',
      method: 'PUT',
      uploadUrl,
      fileUrl,
      objectKey,
      headers: {
        'Content-Type': input.mimeType,
      },
      expiresInSeconds: PRESIGN_EXPIRES_SECONDS,
    };
  }

  if (provider === 'cloudinary') {
    const cloudinaryUrl = process.env.CLOUDINARY_URL || '';
    if (!cloudinaryUrl) {
      throw new Error('Cloud storage (Cloudinary) is not configured.');
    }
    const { apiKey, apiSecret, cloudName } = parseCloudinaryUrl(cloudinaryUrl);
    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = objectKey.replace(/\.[^.]+$/, '');
    const signaturePayload = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(signaturePayload, 'utf8').digest('hex');

    const resourceType = input.mimeType === 'application/pdf' ? 'raw' : 'image';
    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
    const fileUrl = `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${publicId}`;

    return {
      provider: 'cloudinary',
      method: 'POST',
      uploadUrl,
      fileUrl,
      objectKey,
      formFields: {
        api_key: apiKey,
        timestamp: String(timestamp),
        public_id: publicId,
        signature,
      },
      expiresInSeconds: PRESIGN_EXPIRES_SECONDS,
    };
  }

  throw new Error('Cloud storage is not configured for production uploads (set STORAGE_PROVIDER=s3 or cloudinary).');
}

export function isAllowedCloudFileUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const provider = (process.env.STORAGE_PROVIDER || '').toLowerCase();
    if (provider === 's3') {
      const bucket = process.env.AWS_S3_BUCKET || '';
      const region = process.env.AWS_REGION || 'ap-south-1';
      return parsed.hostname === `${bucket}.s3.${region}.amazonaws.com`;
    }
    if (provider === 'cloudinary') {
      return parsed.hostname === 'res.cloudinary.com';
    }
    return false;
  } catch {
    return false;
  }
}
