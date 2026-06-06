const fs = require("fs");
const http = require("http");
const https = require("https");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { URL } = require("url");
const cloud = require("wx-server-sdk");
const sharp = require("sharp");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const IMAGE_FORMATS = new Set(["jpg", "jpeg", "png", "webp", "avif"]);
const VIDEO_FORMATS = new Set(["mp4", "mov", "webm"]);
const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "bmp", "gif", "heic", "heif", "avif"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "mov", "m4v", "webm", "avi", "mkv"]);
const DOWNLOAD_TIMEOUT_MS = 60000;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeFormat(format) {
  const value = String(format || "").toLowerCase();
  return value === "jpeg" ? "jpg" : value;
}

function getExtension(filePath) {
  const cleanPath = String(filePath || "").split("?")[0];
  if (!cleanPath.includes(".")) return "";
  return cleanPath.split(".").pop().toLowerCase();
}

function detectMediaType(event) {
  if (event.mediaType === "image" || event.mediaType === "video") {
    return event.mediaType;
  }

  const extension = getExtension(event.mediaUrl || event.mediaId);
  if (VIDEO_EXTENSIONS.has(extension)) return "video";
  if (IMAGE_EXTENSIONS.has(extension)) return "image";

  return "image";
}

function getContentType(format, mediaType) {
  const normalized = normalizeFormat(format);
  if (mediaType === "video") {
    if (normalized === "webm") return "video/webm";
    if (normalized === "mov") return "video/quicktime";
    return "video/mp4";
  }

  if (normalized === "png") return "image/png";
  if (normalized === "webp") return "image/webp";
  if (normalized === "avif") return "image/avif";
  return "image/jpeg";
}

function getSharpFormat(format) {
  const normalized = normalizeFormat(format);
  return normalized === "jpg" ? "jpeg" : normalized;
}

function getOutputExtension(format) {
  const normalized = normalizeFormat(format);
  return normalized === "jpeg" ? "jpg" : normalized;
}

async function getInputMediaUrl(mediaId, mediaUrl) {
  if (mediaId && mediaId.startsWith("cloud://")) {
    const res = await cloud.getTempFileURL({
      fileList: [mediaId]
    });
    const file = res.fileList && res.fileList[0];

    if (!file || !file.tempFileURL) {
      throw new Error("Failed to get temporary media URL");
    }

    return file.tempFileURL;
  }

  if (mediaUrl && /^https?:\/\//.test(mediaUrl)) {
    return mediaUrl;
  }

  throw new Error("Only cloud file IDs or HTTP media URLs are supported");
}

function downloadBinary(urlString, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    const transport = urlString.startsWith("http://") ? http : https;
    const request = transport.get(urlString, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        if (redirectCount >= 5) {
          reject(new Error("Too many redirects while downloading media"));
          res.resume();
          return;
        }

        const redirectUrl = new URL(res.headers.location, urlString).toString();
        res.resume();
        resolve(downloadBinary(redirectUrl, redirectCount + 1));
        return;
      }

      if (res.statusCode < 200 || res.statusCode >= 300) {
        reject(new Error(`Download failed: HTTP ${res.statusCode}`));
        res.resume();
        return;
      }

      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        resolve({
          buffer: Buffer.concat(chunks),
          contentType: res.headers["content-type"] || ""
        });
      });
    });

    request.setTimeout(DOWNLOAD_TIMEOUT_MS, () => {
      request.destroy(new Error("Download timed out"));
    });
    request.on("error", reject);
  });
}

async function uploadResult(buffer, extension, mediaType, contentType) {
  const cloudPath = `converted/${mediaType}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

  const upload = await cloud.uploadFile({
    cloudPath,
    fileContent: buffer
  });

  return {
    fileID: upload.fileID,
    cloudPath,
    contentType
  };
}

function buildImagePipeline(inputBuffer, event) {
  const targetFormat = normalizeFormat(event.targetFormat || "jpg");
  const quality = clamp(Number(event.quality || 82), 40, 100);
  const stripMetadata = event.stripMetadata !== false;
  let pipeline = sharp(inputBuffer, {
    animated: false,
    limitInputPixels: 80 * 1000 * 1000
  }).rotate();

  if (!stripMetadata) {
    pipeline = pipeline.keepMetadata();
  }

  if (targetFormat === "png") {
    return pipeline.png({
      quality,
      compressionLevel: quality >= 90 ? 6 : 9
    });
  }

  if (targetFormat === "webp") {
    return pipeline.webp({
      quality
    });
  }

  if (targetFormat === "avif") {
    return pipeline.avif({
      quality,
      effort: 4
    });
  }

  return pipeline.jpeg({
    quality,
    mozjpeg: true
  });
}

async function convertImage(inputBuffer, event) {
  const targetFormat = normalizeFormat(event.targetFormat || "jpg");

  if (!IMAGE_FORMATS.has(targetFormat)) {
    return {
      status: "unsupported",
      resultType: "image",
      resultUrl: event.mediaId || event.mediaUrl,
      note: `Unsupported image format: ${targetFormat}`
    };
  }

  const pipeline = buildImagePipeline(inputBuffer, event);
  const resultBuffer = await pipeline.toBuffer();
  const extension = getOutputExtension(targetFormat);
  const upload = await uploadResult(resultBuffer, extension, "image", getContentType(targetFormat, "image"));

  return {
    taskId: `image-${Date.now()}`,
    status: "succeeded",
    resultType: "image",
    resultUrl: upload.fileID,
    outputFormat: extension,
    outputBytes: resultBuffer.length,
    note: `已导出 ${extension.toUpperCase()}，质量 ${clamp(Number(event.quality || 82), 40, 100)}。`
  };
}

function loadFfmpeg() {
  try {
    const ffmpegInstaller = require("@ffmpeg-installer/ffmpeg");
    return ffmpegInstaller.path;
  } catch (error) {
    return null;
  }
}

function getResolutionHeight(resolution) {
  if (resolution === "1080p") return 1080;
  if (resolution === "720p") return 720;
  return null;
}

function convertVideoFile(ffmpegPath, inputPath, outputPath, event) {
  const targetFormat = normalizeFormat(event.targetFormat || "mp4");
  const quality = clamp(Number(event.quality || 82), 40, 100);
  const height = getResolutionHeight(event.resolution);
  const crf = Math.round(34 - ((quality - 40) / 60) * 16);

  return new Promise((resolve, reject) => {
    const args = ["-y", "-i", inputPath];

    if (targetFormat === "webm") {
      args.push("-c:v", "libvpx-vp9", "-crf", `${crf}`, "-b:v", "0");
      if (event.removeAudio) {
        args.push("-an");
      } else {
        args.push("-c:a", "libopus");
      }
    } else {
      args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", `${crf}`, "-movflags", "+faststart");
      if (event.removeAudio) {
        args.push("-an");
      } else {
        args.push("-c:a", "aac");
      }
    }

    if (height) {
      args.push("-vf", `scale=-2:${height}`);
    }

    if (event.stripMetadata !== false) {
      args.push("-map_metadata", "-1");
    }

    args.push("-f", targetFormat, outputPath);

    const child = spawn(ffmpegPath, args);
    const stderr = [];

    child.stderr.on("data", (chunk) => {
      stderr.push(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`FFmpeg exited with code ${code}: ${Buffer.concat(stderr).toString("utf8").slice(-1200)}`));
    });
  });
}

async function convertVideo(inputBuffer, event) {
  const targetFormat = normalizeFormat(event.targetFormat || "mp4");

  if (!VIDEO_FORMATS.has(targetFormat)) {
    return {
      status: "unsupported",
      resultType: "video",
      resultUrl: event.mediaId || event.mediaUrl,
      note: `Unsupported video format: ${targetFormat}`
    };
  }

  const ffmpegPath = loadFfmpeg();
  if (!ffmpegPath) {
    return {
      status: "needs_config",
      resultType: "video",
      resultUrl: event.mediaId || event.mediaUrl,
      note: "视频转换需要安装 @ffmpeg-installer/ffmpeg，或在云函数环境中配置 FFmpeg。"
    };
  }

  const sourceExtension = getExtension(event.mediaUrl || event.mediaId) || "mp4";
  const inputPath = path.join(os.tmpdir(), `input-${Date.now()}.${sourceExtension}`);
  const outputPath = path.join(os.tmpdir(), `output-${Date.now()}.${targetFormat}`);

  try {
    fs.writeFileSync(inputPath, inputBuffer);
    await convertVideoFile(ffmpegPath, inputPath, outputPath, event);
    const resultBuffer = fs.readFileSync(outputPath);
    const upload = await uploadResult(resultBuffer, targetFormat, "video", getContentType(targetFormat, "video"));

    return {
      taskId: `video-${Date.now()}`,
      status: "succeeded",
      resultType: "video",
      resultUrl: upload.fileID,
      outputFormat: targetFormat,
      outputBytes: resultBuffer.length,
      note: `已导出 ${targetFormat.toUpperCase()}，质量 ${clamp(Number(event.quality || 82), 40, 100)}。`
    };
  } finally {
    [inputPath, outputPath].forEach((filePath) => {
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (error) {
        console.warn("cleanup failed", filePath, error);
      }
    });
  }
}

exports.main = async (event) => {
  const mediaType = detectMediaType(event || {});
  const inputUrl = await getInputMediaUrl(event.mediaId, event.mediaUrl);
  const downloaded = await downloadBinary(inputUrl);

  if (mediaType === "video") {
    return convertVideo(downloaded.buffer, event);
  }

  return convertImage(downloaded.buffer, event);
};
