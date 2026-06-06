# Vibe Media Converter

Open-source WeChat Mini Program for image and video format conversion.

Vibe Media Converter lets users upload authorized media, choose an output format, tune quality settings, and save the converted result back to their album. It is designed as a small, practical OSS project for creators, operators, and mini-program developers who need a reusable media conversion workflow.

## UI Preview

These lightweight previews show the current mini-program workflow. Replace them with real WeChat DevTools screenshots after deploying your own AppID.

| Convert media | Review result |
| --- | --- |
| ![Home screen preview](docs/assets/home-preview.svg) | ![Result screen preview](docs/assets/result-preview.svg) |

## Features

- Image conversion: JPG, PNG, WEBP, AVIF
- Video conversion: MP4, MOV, WEBM
- Quality control from 40 to 100
- Optional metadata cleanup for exported files
- Optional video audio removal
- Optional video resize to original size, 1080p, or 720p
- Result preview and save-to-album flow
- WeChat Cloud Function backend using Sharp and FFmpeg
- Monetization UI prototype with free quota, rewarded ads, credit packs, and membership mode
- Open-source project files: MIT license, contributing guide, security policy, and Codex for OSS application draft

## Project Structure

```text
.
├── app.js
├── app.json
├── cloudfunctions/
│   └── convert-media/
│       ├── index.js
│       ├── package.json
│       └── config.json
├── docs/
│   └── codex-for-oss-application.md
├── pages/
│   ├── index/
│   ├── result/
│   ├── about/
│   ├── privacy/
│   └── terms/
└── utils/
    ├── api.js
    ├── config.js
    ├── account.js
    └── payment.js
```

## Local Development

1. Open WeChat DevTools.
2. Import this directory: `/Users/a1122/Documents/小程序`.
3. Copy `project.private.config.example.json` to `project.private.config.json` and set your mini-program AppID.
4. Update `utils/config.js`:
   - `cloudEnvId`, if you are deploying the conversion cloud function
   - `rewardedVideoAdUnitId`, if you want rewarded ads
   - `appProfile.operatorName`
   - `appProfile.contactEmail`
   - `appProfile.supportContact`
5. Build and preview the mini program.

When no cloud environment is available, the frontend keeps a demo mode that returns the original file after a short delay. This makes the UI easy to test before backend deployment.

## Cloud Function Deployment

The conversion backend lives in `cloudfunctions/convert-media`.

```bash
cd cloudfunctions/convert-media
npm install
```

Then upload and deploy the function from WeChat DevTools.

The function uses:

- `sharp` for image conversion
- `@ffmpeg-installer/ffmpeg` for video conversion
- `wx-server-sdk` for cloud file access and result upload

Recommended cloud function settings are already in `config.json`:

- timeout: 300 seconds
- memory: 1024 MB

For larger videos, increase memory, timeout, or move conversion to a dedicated media processing service.

## API Contract

The frontend calls the `convert-media` cloud function with:

```js
{
  mediaId: "cloud://...",
  mediaUrl: "https://...",
  mediaType: "image",
  sourceFormat: "JPG",
  targetFormat: "webp",
  quality: 82,
  resolution: "original",
  stripMetadata: true,
  removeAudio: false
}
```

Successful responses look like:

```js
{
  taskId: "image-...",
  status: "succeeded",
  resultType: "image",
  resultUrl: "cloud://...",
  outputFormat: "webp",
  outputBytes: 123456,
  note: "已导出 WEBP，质量 82。"
}
```

## Responsible Use

This project is for converting media that the user owns or has permission to process. Do not use it to process private, illegal, infringing, or unauthorized content.

For production use, add:

- Upload size limits
- Abuse reporting
- Short retention policies for source and result files
- Content moderation when required by your platform or jurisdiction
- Clear privacy policy and user terms with your real operator information

## Open Source Readiness

This repository includes the files usually expected by OSS contributors:

- `LICENSE`
- `CONTRIBUTING.md`
- `CODE_OF_CONDUCT.md`
- `SECURITY.md`
- `.gitignore`
- `docs/codex-for-oss-application.md`

The Codex for OSS application draft is a starting point. Before submitting, publish the repository on GitHub, make at least one real commit, and replace placeholders with your GitHub URL, maintainer identity, and project roadmap.

## License

MIT
