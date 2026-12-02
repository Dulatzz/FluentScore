# Security

## Reporting a problem

Please do not open a public issue for a security problem. Write to **dulatkopbergen@gmail.com**
with "FluentScore security" in the subject, and include:

- what the problem is and where (page, endpoint or file);
- steps to reproduce it;
- what an attacker could do with it.

We answer within 7 days, agree a date for a fix, and credit you in the release notes if you wish.
Please give us reasonable time to fix the problem before you publish details.

## Scope

In scope: this repository and the copy run by the FluentScore team.
Out of scope: copies run by other operators (contact them), Google Gemini, and attacks that need
physical access to a user's device.

## How the app protects data

- Passwords are stored as scrypt hashes with a random salt per user.
- Voice recordings are kept only in memory and temporary files during scoring, then deleted.
- AI endpoints refuse requests from users who have not given AI consent.
- Ordinary users can write only to the team and cannot search for other users.
- Secrets (`backend/.env`, Google keys) are never committed; see `.gitignore`.

Operators should serve the app over HTTPS only, because sign-in uses HTTP Basic authentication.
