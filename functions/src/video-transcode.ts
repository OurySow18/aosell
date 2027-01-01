import type { protos } from '@google-cloud/video-transcoder';

// Job settings for a post video, kept apart from index.ts so the "with or
// without sound" choice can be tested without the Transcoder client.

export const TRANSCODER_JOB_TOPIC = 'transcoder-jobs';
export const POSTER_FILE_PREFIX = 'poster';

type JobConfig = protos.google.cloud.video.transcoder.v1.IJobConfig;

export interface PostVideoJobInput {
  bucket: string;
  /** post-media/{uid}/{postId}.{ext} */
  filePath: string;
  ownerUserId: string;
  postId: string;
  projectId: string;
  /** Videos filmed without sound make an audio stream fail the whole job. */
  withAudio: boolean;
}

export function postVideoOutputUri(bucket: string, ownerUserId: string, postId: string) {
  return `gs://${bucket}/post-media-transcoded/${ownerUserId}/${postId}/`;
}

/**
 * One playable MP4 (H.264, plus AAC when there is sound) and one cover
 * image. Ad-hoc config, not a "preset/web-hd" template: those produce
 * segmented DASH output, not one file. Resolution is left unset so portrait
 * phone footage keeps its own size.
 */
export function buildPostVideoJob(input: PostVideoJobInput) {
  const elementaryStreams: NonNullable<JobConfig['elementaryStreams']> = [
    // Constant quality (CRF 21) with a slower preset: the encoder spends
    // fewer bits where the picture is simple instead of a fixed 2.5 Mbit/s.
    // Tested on a real 54 s post (2026-12-30): 27 % smaller file, same
    // quality vs the source at iPhone screen width (SSIM 0.962 both).
    // No width/height cap on purpose: on a rotated iPhone video the
    // Transcoder applies it before rotation, and a 1080 cap came out 496 wide.
    {
      key: 'video-stream0',
      videoStream: {
        h264: { bitrateBps: 2_500_000, frameRate: 30, rateControlMode: 'crf', crfLevel: 21, profile: 'high', preset: 'slow' },
      },
    },
  ];
  if (input.withAudio) {
    elementaryStreams.push({ key: 'audio-stream0', audioStream: { codec: 'aac', bitrateBps: 128_000 } });
  }

  const config: JobConfig = {
    elementaryStreams,
    muxStreams: [
      {
        key: 'output',
        // Fixed name so onPostVideoTranscoded can recognise the ready file.
        fileName: 'output.mp4',
        container: 'mp4',
        elementaryStreams: input.withAudio ? ['video-stream0', 'audio-stream0'] : ['video-stream0'],
      },
    ],
    // A single frame half a second in (the very first frame is often black),
    // used as the video's cover in the feed and in shared-link previews.
    // Only the width is set, so the source's aspect ratio is kept.
    spriteSheets: [
      {
        filePrefix: POSTER_FILE_PREFIX,
        spriteWidthPixels: 720,
        columnCount: 1,
        rowCount: 1,
        totalCount: 1,
        startTimeOffset: { nanos: 500_000_000 },
        format: 'jpeg',
      },
    ],
    pubsubDestination: { topic: `projects/${input.projectId}/topics/${TRANSCODER_JOB_TOPIC}` },
  };

  return {
    inputUri: `gs://${input.bucket}/${input.filePath}`,
    outputUri: postVideoOutputUri(input.bucket, input.ownerUserId, input.postId),
    config,
    // Read back when the job ends, to retry without sound if needed.
    // (The post id is read back from inputUri: label values must be lowercase.)
    labels: { audio: input.withAudio ? 'yes' : 'no' },
  };
}

/** The Transcoder error for a video that has no sound track. */
export function isMissingAudioError(message: string | null | undefined) {
  return typeof message === 'string' && /audio track/i.test(message);
}

/** post-media/{uid}/{postId}.{ext} → { ownerUserId, postId }, or null for any other file. */
export function parsePostVideoPath(filePath: string) {
  const match = /^post-media\/([^/]+)\/([^/]+)\.[^./]+$/.exec(filePath);
  return match ? { ownerUserId: match[1], postId: match[2] } : null;
}

/** gs://bucket/post-media/{uid}/{postId}.{ext} → bucket + file path. */
export function parseGsUri(uri: string | null | undefined) {
  const match = typeof uri === 'string' ? /^gs:\/\/([^/]+)\/(.+)$/.exec(uri) : null;
  return match ? { bucket: match[1], filePath: match[2] } : null;
}
