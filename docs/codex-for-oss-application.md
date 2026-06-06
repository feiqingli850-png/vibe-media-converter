# Codex for OSS Application Draft

Use this draft after publishing the repository on GitHub.

Official pages:

- Application form: https://openai.com/form/codex-for-oss/
- Program overview: https://developers.openai.com/community/codex-for-oss
- Program terms: https://developers.openai.com/codex/codex-for-oss-terms

## Repository URL

`https://github.com/<your-github-user-or-org>/vibe-media-converter`

## Form Checklist

- First name
- Last name
- Email associated with your ChatGPT account
- Public GitHub username
- Public GitHub repository URL
- Primary maintainer or core maintainer role
- Why the repository qualifies
- Whether you are interested in Codex Security and/or API credits
- OpenAI Organization ID
- How API credits will be used
- Anything else OpenAI should know

## Project Name

Vibe Media Converter

## Project Summary

Vibe Media Converter is an open-source WeChat Mini Program and cloud-function backend for practical image and video format conversion. It helps creators and mini-program developers convert authorized media between JPG, PNG, WEBP, AVIF, MP4, MOV, and WEBM, while keeping a clear privacy and responsible-use boundary.

## Maintainer Role

I am the creator and maintainer of the repository. I maintain the mini-program frontend, the `convert-media` cloud function, documentation, and project roadmap.

## Why This Project Matters

Media conversion is a common need for creators, small businesses, and mini-program developers, but many examples are either closed-source, tied to paid services, or only cover a single media type. This project gives developers a working WeChat Mini Program structure, a deployable cloud function, and responsible-use documentation that can be reused or adapted.

The project is intentionally scoped to authorized media conversion rather than content removal or copyright circumvention. It can become a reference implementation for small media tooling in the WeChat ecosystem.

## Current Capabilities

- Mini Program UI for uploading images and videos
- Image conversion through Sharp
- Video conversion through FFmpeg
- Output quality controls
- Metadata cleanup option
- Optional audio removal for videos
- Result preview and save-to-album flow
- Privacy policy, user terms, security policy, and contribution guide

## How Codex Would Help

I would use Codex for:

- Reviewing pull requests for media conversion edge cases
- Improving FFmpeg presets and failure handling
- Adding tests and fixtures for cloud function conversion behavior
- Refactoring the mini-program UI into smaller components
- Maintaining documentation for WeChat deployment, privacy, and production operations
- Triaging issues from users who deploy the project in different cloud environments

## API Credits Use Case

If API credits are available, I would use them only for eligible open-source maintainer workflows, such as:

- Issue triage summaries
- PR review assistance
- Documentation improvement
- Release-note drafts
- Maintainer automation experiments

The core media conversion feature does not require OpenAI API calls.

## Project Roadmap

- Add cloud-function unit tests around format validation
- Add sample media fixtures with small open-license files
- Add batch conversion workflow
- Add upload size and duration guards
- Add optional queue-based conversion for larger videos
- Add GitHub Actions checks for JavaScript syntax and documentation links

## Notes Before Submitting

- Publish the repository publicly.
- Replace placeholder maintainer contact details.
- Make an initial commit and add a short release tag.
- Add screenshots or a short demo GIF to the README.
- Submit only accurate information. Program terms say selection is not guaranteed and OpenAI may verify maintainer status or repository control.
