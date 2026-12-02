# Notice

FluentScore Open
Copyright (C) 2025–2026 the FluentScore contributors

## Source code

All source code in this repository (the `backend` and `frontend` folders, except the files listed
below) is free software: you can redistribute it and/or modify it under the terms of the GNU Affero
General Public License as published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version. See [LICENSE](LICENSE).

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without
even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.

## Learning content

The following learning content is licensed under the Creative Commons Attribution-ShareAlike 4.0
International licence (CC BY-SA 4.0). See [LICENSES/CC-BY-SA-4.0.txt](LICENSES/CC-BY-SA-4.0.txt).

- `backend/content/reading.json`, `listening.json`, `writing.json`, `writing_task1.json`
  (texts, recording scripts, questions, answers and charts)
- `frontend/src/app/prep/rules.ts`, `texts.ts`, `stories.ts` (writing rules, graded texts, stories)
- `frontend/src/app/shared/speaking-topics.ts` (speaking topics and cue cards)
- `frontend/public/audio/*.mp3` (recordings generated from the scripts above)

Attribution when you reuse it: "FluentScore Open, CC BY-SA 4.0,
https://github.com/Dulatzz/FluentScore".

## Third-party material

| Material | Where | Licence | Source |
|----------|-------|---------|--------|
| Golos Text font | `frontend/public/fonts/golos-text-*` | SIL OFL 1.1 (`OFL-golostext.txt`) | Paratype |
| Literata font | `frontend/public/fonts/literata-*` | SIL OFL 1.1 (`OFL-literata.txt`) | TypeTogether for Google |
| Piper text to speech, used to make the audio | not included | MIT | https://github.com/rhasspy/piper |
| Voice `en_GB-vctk-medium`, trained on the VCTK Corpus 0.92 (Yamagishi, Veaux, MacDonald, University of Edinburgh, CSTR) | used for `frontend/public/audio` | CC BY 4.0 | https://datashare.ed.ac.uk/handle/10283/3443 |
| Angular, FastAPI, SQLAlchemy and other packages | installed by npm and pip | their own licences (MIT, BSD, Apache-2.0) | `frontend/package.json`, `backend/requirements.txt` |

## Services

AI assessment, when a user switches it on, uses the Google Gemini API under the terms of the
operator's Google account. Google Gemini is not part of this software and is not covered by the
licences above.

## Trademarks

IELTS is a registered trademark of the British Council, IDP: IELTS Australia and Cambridge
University Press & Assessment. This project is not affiliated with them.
