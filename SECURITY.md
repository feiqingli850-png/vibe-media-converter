# Security Policy

## Reporting a Vulnerability

Please open a private security advisory on GitHub, or contact the maintainer listed in the deployed app profile.

When reporting, include:

- Affected version or commit
- Reproduction steps
- Expected and actual behavior
- Whether uploaded media, credentials, or user data may be exposed

## Deployment Security Notes

- Do not commit WeChat AppSecret, cloud credentials, API keys, payment keys, or storage bucket secrets.
- Keep `project.private.config.json` out of Git.
- Limit upload size and duration before enabling public traffic.
- Store source and converted files only as long as needed.
- Treat FFmpeg as an untrusted media parser boundary. Keep dependencies patched and run conversion in a restricted cloud function or isolated worker.
- Validate target formats on the server, not only in the mini-program UI.
- `npm audit` may report transitive advisories from `wx-server-sdk` and its CloudBase dependencies. Prefer the latest stable SDK version, keep the function isolated, and monitor upstream releases before overriding nested dependencies.

## Supported Versions

The `main` branch receives security fixes.
