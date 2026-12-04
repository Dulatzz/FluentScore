# FluentScore Open

Free, open-source IELTS practice with the interface in English, Russian and Kazakh.

*Бесплатная подготовка к IELTS с открытым кодом, интерфейс на русском, казахском и английском.*
*IELTS-ке ашық кодты тегін дайындық, интерфейсі қазақ, орыс және ағылшын тілдерінде.*

FluentScore Open covers all four IELTS skills, a full mock exam and a study section. Speaking and
Writing can optionally be scored by AI (Google Gemini). Everything else works without AI, without
an account on any other service, and without adverts or tracking.

It is built for learners in Kazakhstan and Central Asia who prepare for IELTS without a tutor or
paid course, and for teachers and schools who want to run their own copy for a class
(UN Sustainable Development Goal 4, targets 4.4 and 4.5).

## What it does

| Area | What the learner gets |
|------|-----------------------|
| Reading | Academic texts with 40 questions, highlighting, timer, band from the official 40-point scale |
| Listening | Recordings in four parts with 40 questions, played once in exam mode |
| Writing | Task 1 with charts and Task 2 essays, word count, timer, drafts kept in the browser |
| Speaking | Parts 1–3 with cue cards, recording, waveform, talk-share and pause count on the device |
| Mock exam | Reading 60 min, Listening 4 parts, Writing 60 min, Speaking; overall band |
| Study | Writing rules with exercises, graded texts with glossed words, short stories read aloud |
| AI assessment (optional) | Band per criterion, corrections and a stronger version of the answer |

## Principles

- **AI is opt-in.** It is off until the learner says yes, at the moment of use, with a plain
  explanation of what goes to Google. Saying no changes nothing else.
- **Voice is never stored.** A recording is converted, sent for scoring if allowed, and deleted.
- **The learner controls the data.** Profile → My data: switch AI off, download everything as
  one JSON file, delete the account and all history in one step.
- **A person checks the AI.** Every result has "The band looks wrong"; admins see these reports.
- **No adverts, analytics, trackers or third-party fonts.** Fonts and audio are served locally.
- **Bands are estimates for practice**, not official IELTS results.

See [PRIVACY.md](PRIVACY.md) for the full privacy notice.

## Run it locally

Requirements: Python 3.12, Node.js 20 or newer, PostgreSQL 15 or newer.
Optional: ffmpeg (for Speaking scoring) and a Google Gemini API key (for AI assessment).

```bash
# 1. Database
createdb fluentscore

# 2. Backend
python -m venv .venv
.venv/Scripts/activate            # Windows; on macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
cp backend/.env.example backend/.env   # then edit DATABASE_URL, and GEMINI_API_KEY if you want AI
python -m backend.content.load_content --apply   # loads the Reading, Listening and Writing tasks
uvicorn backend.main:app --port 8000

# 3. Frontend
cd frontend
npm ci
npx ng serve                       # http://localhost:4200
```

Create an account in the app. To make it an admin:

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

### Configuration (`backend/.env`)

| Variable | Default | Meaning |
|----------|---------|---------|
| `DATABASE_URL` | `postgresql+psycopg2://postgres@localhost:5432/fluentscore` | SQLAlchemy database URL |
| `GEMINI_API_KEY` | empty | Without it the app works, Speaking and Writing are not scored |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Gemini model name |
| `GEMINI_FALLBACK_MODELS` | `gemini-3.6-flash` | Comma-separated models tried when the main one is overloaded or does not answer |
| `ALLOWED_ORIGINS` | `http://localhost:4200,http://127.0.0.1:4200` | Frontend addresses allowed by CORS |
| `FFMPEG_PATH` | `ffmpeg` on PATH | Path to ffmpeg, needed to score Speaking |

## Running a copy for other people

You may run, change and share FluentScore Open under the GNU Affero General Public License.
If you run a **modified** copy that other people use over a network, the licence asks you to offer
them your source code. The app already shows a "Source code" link on the sign-in page, in Profile
and on the privacy page: point `SOURCE_URL` in `frontend/src/app/core/api.ts` at your repository.

When you run a copy, you are responsible for your users' data. Update the contact details and the
operator in `PRIVACY.md` and `frontend/src/app/privacy.component.ts`, and use a Gemini plan whose
data terms you are able to explain to your users.

## Licences

| Part | Licence |
|------|---------|
| Source code | [GNU AGPL-3.0-or-later](LICENSE) |
| Learning content: tasks, texts, rules, stories, topics, and the generated audio | [CC BY-SA 4.0](LICENSES/CC-BY-SA-4.0.txt) |
| Fonts Golos Text and Literata | SIL Open Font License 1.1 (files next to the fonts) |
| Voice used for the audio (VCTK) | CC BY 4.0 |

Details and credits are in [NOTICE.md](NOTICE.md).

How the project meets the indicators of the DPG Standard is described in [docs/dpg](docs/dpg/).

IELTS is a registered trademark of the British Council, IDP: IELTS Australia and Cambridge
University Press & Assessment. FluentScore Open is not affiliated with, endorsed by or approved by
them. The tasks are original practice material written in the IELTS format.

## Contributing

Issues and pull requests are welcome, including translations and new learning content.
Start with [CONTRIBUTING.md](CONTRIBUTING.md). Everyone taking part follows the
[Code of Conduct](CODE_OF_CONDUCT.md). Security problems: see [SECURITY.md](SECURITY.md).

Contact: dulatkopbergen@gmail.com
