import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

/**
 * Resume storage in a PRIVATE S3 bucket (or any S3-compatible store such as
 * Cloudflare R2 / MinIO when S3_ENDPOINT is set).
 *
 * We store only the object key in MongoDB — never a public URL. Admins get a
 * short-lived presigned link each time they open a resume.
 *
 * Env: S3_BUCKET, S3_REGION, S3_ACCESS_KEY, S3_SECRET_KEY, optional S3_ENDPOINT.
 */

/** How long a presigned resume link stays valid. */
export const RESUME_LINK_TTL_SECONDS = 5 * 60;

const KEY_PREFIX = "resumes/";

interface S3Config {
  client: S3Client;
  bucket: string;
}

let cached: S3Config | null = null;

function getS3(): S3Config {
  if (cached) return cached;

  const bucket = process.env.S3_BUCKET;
  const region = process.env.S3_REGION;
  const accessKeyId = process.env.S3_ACCESS_KEY;
  const secretAccessKey = process.env.S3_SECRET_KEY;
  const endpoint = process.env.S3_ENDPOINT || undefined;

  if (!bucket || !region || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Resume storage is not configured: set S3_BUCKET, S3_REGION, S3_ACCESS_KEY and S3_SECRET_KEY."
    );
  }

  cached = {
    bucket,
    client: new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
      ...(endpoint && { endpoint, forcePathStyle: true }),
    }),
  };
  return cached;
}

/** Only keys we created may be signed or deleted. */
export function isResumeKey(key: unknown): key is string {
  return (
    typeof key === "string" &&
    key.startsWith(KEY_PREFIX) &&
    key.length <= 300 &&
    !key.includes("..") &&
    /^[\w./-]+$/.test(key)
  );
}

/** Builds a unique, non-guessable object key, e.g. `resumes/<jobId>/<appId>-<rand>/Asha_CV.pdf`. */
export function buildResumeKey(jobId: string, applicationId: string, filename: string): string {
  const rand = randomUUID().slice(0, 8);
  return `${KEY_PREFIX}${jobId}/${applicationId}-${rand}/${filename}`;
}

/** Uploads a validated resume and returns its object key. */
export async function uploadResume(
  bytes: Uint8Array,
  key: string,
  meta: { contentType: string; applicationId: string; jobId: string }
): Promise<string> {
  const { client, bucket } = getS3();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: meta.contentType,
      ContentLength: bytes.byteLength,
      ServerSideEncryption: process.env.S3_ENDPOINT ? undefined : "AES256",
      Metadata: { applicationId: meta.applicationId, jobId: meta.jobId },
    })
  );
  return key;
}

/**
 * Short-lived link to a resume. `inline` opens PDFs in the browser; otherwise
 * the browser downloads the file with its original (sanitised) name.
 */
export async function getResumeUrl(
  key: string,
  { filename, contentType, inline }: { filename: string; contentType: string; inline: boolean }
): Promise<string> {
  if (!isResumeKey(key)) throw new Error("Invalid resume key.");
  const { client, bucket } = getS3();
  const asciiName = filename.replace(/[^\w.-]/g, "_");
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentType: contentType,
      ResponseContentDisposition: `${inline ? "inline" : "attachment"}; filename="${asciiName}"`,
      ResponseCacheControl: "private, no-store",
    }),
    { expiresIn: RESUME_LINK_TTL_SECONDS }
  );
}

/** Deletes resume objects. Errors are logged, never thrown, so cleanup can't block a delete. */
export async function deleteResumes(keys: string[]): Promise<void> {
  const valid = [...new Set(keys.filter(isResumeKey))];
  if (valid.length === 0) return;
  try {
    const { client, bucket } = getS3();
    // DeleteObjects accepts up to 1000 keys per call.
    for (let i = 0; i < valid.length; i += 1000) {
      const result = await client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: valid.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true },
        })
      );
      for (const err of result.Errors ?? []) {
        console.warn("[resumes] could not delete", err.Key, err.Code, err.Message);
      }
    }
  } catch (err) {
    console.warn("[resumes] delete failed:", err);
  }
}
