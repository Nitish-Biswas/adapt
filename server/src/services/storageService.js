import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v4 as uuid } from "uuid";

function hasS3Config() {
  return Boolean(process.env.AWS_S3_BUCKET && process.env.AWS_REGION);
}

function getClient() {
  return new S3Client({
    region: process.env.AWS_REGION
  });
}

export async function uploadNoteObject({ file, userId, subjectId }) {
  const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "-");
  const key = `users/${userId}/subjects/${subjectId}/${Date.now()}-${uuid()}-${safeName}`;

  if (!hasS3Config()) {
    return {
      key: `local-dev/${key}`,
      publicUrl: ""
    };
  }

  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype
  });

  await getClient().send(command);

  return {
    key,
    publicUrl: `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`
  };
}

export async function createPresignedUpload({ filename, mimeType, userId, subjectId }) {
  if (!hasS3Config()) {
    return {
      key: `local-dev/users/${userId}/subjects/${subjectId}/${Date.now()}-${filename}`,
      uploadUrl: "",
      localOnly: true
    };
  }

  const key = `users/${userId}/subjects/${subjectId}/${Date.now()}-${uuid()}-${filename}`;
  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
    ContentType: mimeType
  });

  return {
    key,
    uploadUrl: await getSignedUrl(getClient(), command, { expiresIn: 900 }),
    localOnly: false
  };
}
