# Contributing

Thanks for helping improve Vibe Media Converter.

## Development Flow

1. Fork the repository.
2. Create a feature branch.
3. Make a focused change.
4. Test the mini program in WeChat DevTools.
5. If you change `cloudfunctions/convert-media`, run `npm install` in that function directory and test image conversion before opening a PR.

## Pull Request Checklist

- Describe the user-facing behavior change.
- Include screenshots or short screen recordings for UI changes.
- Note whether the change affects image conversion, video conversion, monetization UI, or privacy behavior.
- Keep secrets out of the repo. Do not commit `project.private.config.json`, cloud credentials, API keys, or production bucket names.

## Coding Style

- Keep JavaScript simple and dependency-light.
- Prefer clear function names over large comments.
- Keep user-facing copy concise.
- Return explicit `needs_config` or `unsupported` states when backend requirements are missing.

## Responsible Scope

This project is for authorized media conversion. Please do not submit features that encourage unauthorized content processing, privacy violations, or platform abuse.
