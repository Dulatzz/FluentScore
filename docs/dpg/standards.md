# Standards and best practices (DPG Standard, indicator 8)

FluentScore Open uses common technical standards and open-source practices to make the platform accessible, reusable and easier to maintain.

## Technologies and formats

1. PostgreSQL – for structured database storage.
2. JSON – for data exchange and personal data export.
3. REST API – for communication between the frontend and backend. FastAPI publishes an OpenAPI description of the API at `/docs` on a running server.
4. HTTPS – recommended for secure communication between users and the application.
5. GNU AGPL-3.0 – for open-source software distribution.
6. CC BY-SA 4.0 – for educational content sharing.
7. WCAG 2.2 level AA – the interface was checked for colour contrast (lowest ratio 4.9:1), keyboard use, accessible names of controls, reduced motion and page language.

The platform supports English, Russian and Kazakh languages. This makes it more accessible to users in Kazakhstan and Central Asia.

The project also provides documentation and security guidelines to support developers and future contributors.

## Evidence from GitHub

- [README.md](../../README.md)
- [LICENSE](../../LICENSE)
- [NOTICE.md](../../NOTICE.md)
- [SECURITY.md](../../SECURITY.md)

## Why this criterion is important

Using open standards makes FluentScore easier to understand, maintain and improve. It also helps other developers reuse the project and build compatible services.

## Recommendation

Complete the accessibility check with a manual test in a screen reader (NVDA, TalkBack). Document the data formats more clearly. Also add automated tests for accessibility and compatibility.
