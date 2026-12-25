import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { extname } from 'path';

export async function uploadToR2(file: Express.Multer.File): Promise<string> {
  const randomName = Array(32)
    .fill(null)
    .map(() => Math.round(Math.random() * 16).toString(16))
    .join('');
  const filename = `${randomName}${extname(file.originalname)}`;
  
  const bucketName = 
    process.env.R2_BUCKET_NAME || 
    process.env.BUCKET_NAME || 
    process.env.S3_BUCKET_NAME || 
    'egide_project';

  const endpoint = 
    process.env.R2_ENDPOINT || 
    process.env.CLOUDFLARE_R2_ENDPOINT || 
    process.env.S3_ENDPOINT || 
    process.env.AWS_ENDPOINT;

  const accessKeyId = 
    process.env.R2_ACCESS_KEY_ID || 
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || 
    process.env.AWS_ACCESS_KEY_ID || 
    process.env.S3_ACCESS_KEY_ID || '';

  const secretAccessKey = 
    process.env.R2_SECRET_ACCESS_KEY || 
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || 
    process.env.AWS_SECRET_ACCESS_KEY || 
    process.env.S3_SECRET_ACCESS_KEY || '';

  console.log("R2 Upload Attempt Diagnostics:", {
    endpoint,
    bucketName,
    hasAccessKey: !!accessKeyId,
    accessKeyIdLength: accessKeyId.length,
    hasSecretKey: !!secretAccessKey,
    secretAccessKeyLength: secretAccessKey.length,
    fileName: filename
  });

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    console.error("R2 configuration missing:", { 
      endpoint: !!endpoint, 
      accessKeyId: !!accessKeyId, 
      secretAccessKey: !!secretAccessKey, 
      bucketName 
    });
    throw new Error("Cloudflare R2 environment variables are missing on the server! Please check your .env file keys.");
  }

  const s3 = new S3Client({
    region: 'auto',
    endpoint,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
    forcePathStyle: true,
  });

  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: filename,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );
  } catch (error) {
    console.error("Failed to upload file to Cloudflare R2:", error);
    throw error;
  }

  const publicDomain = 
    process.env.R2_PUBLIC_DOMAIN || 
    process.env.PUBLIC_DOMAIN || 
    process.env.CDN_DOMAIN || 
    'https://media.bbaconsults.com';
    
  const cleanDomain = publicDomain.endsWith('/') ? publicDomain.slice(0, -1) : publicDomain;
  return `${cleanDomain}/${filename}`;
}
