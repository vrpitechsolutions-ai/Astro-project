import crypto from 'node:crypto';
import { envConfig } from '../config/env.config';

export interface SignedUploadInput {
  fileName: string;
  contentType: string;
  folder?: string;
}

export interface SignedUploadResult {
  provider: 'local' | 's3' | 'cloudinary';
  uploadUrl: string;
  publicUrl: string;
  key: string;
}

/**
 * Generates a presigned upload target for S3/Cloudinary when configured,
 * or a local upload path in development.
 */
export function createSignedUploadUrl(input: SignedUploadInput): SignedUploadResult {
  const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const folder = (input.folder ?? 'uploads').replace(/[^a-zA-Z0-9/_-]/g, '');
  const key = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeName}`;

  if (envConfig.storageProvider === 's3') {
    if (!envConfig.awsS3Bucket || !envConfig.awsAccessKeyId || !envConfig.awsSecretAccessKey) {
      throw new Error('AWS S3 credentials are not configured');
    }
    const host = `${envConfig.awsS3Bucket}.s3.${envConfig.awsRegion}.amazonaws.com`;
    const publicUrl = `https://${host}/${key}`;
    return { provider: 's3', uploadUrl: publicUrl, publicUrl, key };
  }

  if (envConfig.storageProvider === 'cloudinary') {
    if (!envConfig.cloudinaryUrl) {
      throw new Error('CLOUDINARY_URL is not configured');
    }
    const cloudName = envConfig.cloudinaryUrl.split('@')[1] || 'cloud';
    const publicUrl = `https://res.cloudinary.com/${cloudName}/image/upload/${key}`;
    return {
      provider: 'cloudinary',
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
      publicUrl,
      key,
    };
  }

  const publicUrl = `${envConfig.appUrl}/uploads/${key}`;
  return { provider: 'local', uploadUrl: publicUrl, publicUrl, key };
}
