# Chalkline

Habits, training, food, focus and posture in one app, for phone and laptop. Free, no account, and your log stays on your device.

It covers the same jobs as a popular self-improvement app, with its own name, design, words and code.

## Use it

Open https://mithunmateti.github.io/chalkline/ on any phone, tablet or computer. To give it an icon and use it offline, install it from Settings inside the app. Each browser keeps its own log, so save a backup from Settings now and then.

Every push to `main` tests the app and updates the site (`.github/workflows/web.yml`). This needs Settings, Pages, Source set to "GitHub Actions" once.

The sections below are only for people who want separate installable apps.

## Run it on a laptop

- **Windows:** unzip `Chalkline-1.0.0-win.zip` and open `Chalkline.exe`. It isn't code-signed (certificates cost money), so Windows may warn you the first time.
- **Linux:** make `Chalkline-1.0.0.AppImage` executable and open it.
- **Mac:** on a Mac, run `npm install`, then `npm run dist:mac`.

## Put it on a phone

- **Android 7 or newer:** copy `Chalkline-1.0.0-android.apk` to the phone, open it, and allow installs from that source when asked. To build it yourself, install Android Studio (free), then run `npm install` and `npm run android:apk`.
- **iPhone:** on a Mac with Xcode (free), run `npm install && npm run build && npx cap sync ios`, open `ios/App`, choose your own Apple ID as the team and press Run. With a free Apple ID the app has to be reinstalled every 7 days.
- **Either, without building:** host the `dist` folder on any free static host with HTTPS, open it on the phone and choose "Add to Home Screen". A page on HTTPS can't reach a home server on plain HTTP, so use the native app for friends, or put the server behind HTTPS.

## Coach tools

- **Speaking:** records up to a minute and measures pace, pauses, tone and volume on the device. No key needed, and the recording isn't kept. It can't hear words, so it doesn't count fillers like "um".
- **Style check and muscle map:** read a photo with the AI you connect below. Your head is covered on the device first, and you see the exact picture before it is sent. Only the written result is kept. Muscle map is for adults and gives training advice, never a score. With Google Gemini, style check is for adults too, because of Google's age rule.

## Who can use it

Chalkline is for people aged 13 and over. Under 18, a parent or guardian agrees on the device before the app opens, and can withdraw that in Settings. Ages and permission are taken on trust: nothing checks them. Gender and pronouns are optional; only pronouns are sent to an AI, if you connect one.

## Comeback

Home counts the days you show up, in runs of 30. Anything logged counts. One missed day is forgiven, and two in a row start a new run (`src/lib/comeback.ts`).

## Rough days, notes, patterns and cards

- **Rough day:** cuts today to what's already done plus the habit you keep best. The rest is off, so streaks hold. Worth up to 50 XP, twice in any seven days.
- **Note for a bad day:** written by you, shown when you miss a day or have a rough one. Never sent to an AI or your crew.
- **What goes together** (Coach): how much of everything else you finish with and without each habit, over 90 days. Needs 7 days of each, and hides gaps that could be chance (`src/lib/patterns.ts`).
- **Comeback card:** a picture of your day count, drawn on the device.

## Weekly plan

Once a week Today offers to look at the last two weeks and suggest what to ease, raise, add or remove. With an AI connected it writes the suggestions; without one, simple rules do (`src/lib/week.ts`). Nothing changes until you agree, and past days keep the amounts they had. The AI gets habit names and how often they were done, goal titles, chosen areas, training days, workout and focus totals, suggestions turned down, adult or not, and what fills your days (with work hours and type). The app doesn't add your name, height, weight, food, rough days or note. Gemini is for adults, because of Google's age rule.

## Body plan

Questions about goals, equipment, time and sore spots, plus a short check (push-ups, squats, plank, pull-ups), make a training week (`src/lib/body.ts`). Each move starts from the check and then follows what was really done: more reps first, then a harder version. It all runs on the device. Under 18 it gives at most three strength days a week and lighter, longer sets, takes no body photos, sets no weight goals and says plainly that nothing makes you taller. Anyone who should ask a doctor first gets gentle sessions only.

## Your day

Setup asks when school, classes or work start and end, and on which days. Habits tied to that ("Move after school"), the training slot and new suggestions follow those hours, including late school days and night shifts (`src/lib/day.ts`). A time of day picked by hand stays put. The hours stay out of anything sent to an AI.

## Focus

- **Timer:** a full-screen session, with a wait or an exercise before leaving early, and schedules that offer a session at set hours.
- **Earn time:** an exercise earns 15 minutes of screen time, up to a daily limit. Amounts follow the last fitness check. Reps are counted by taps, on trust.
- **Alarm:** a bedside clock that rings until an exercise is done. It only rings while it stays open on the screen.

A web app can't block other apps, so "Block the apps for real" explains how to do that in the phone's own settings (`src/lib/screen.ts`).

## Breathing

Two paced patterns under Coach, and a one-minute version as a way to leave a focus session early.

## Suggestions

The first setup question asks whether you're a school student, a college student, working, or something else. Workers also say when they work and what the work is like; the app never asks for a job title. The starting plan and the "Suggested for you" list on Home are picked from that and from your chosen areas. It all runs on the device, with no AI. To add a suggestion, edit `src/lib/suggest.ts`.

## Free AI (optional)

The coach works offline using rules and your own log. For a written weekly plan, open-ended chat and photos, open Settings and choose:

- **Coach** (Google Gemini): a free key from aistudio.google.com. Free-plan data may be used by Google. The key stays on your device. Never put one in this repository: the site is public.
- **Ollama:** runs on your own laptop, fully private. Start it with `OLLAMA_ORIGINS=*` so the app may connect.

## Sync phone and laptop

Open Settings, then "Sync phone and laptop", and paste a GitHub token that has only the "gist" permission. Use the same token on each device. The log is compressed and encrypted on the device (AES-256, key derived from the token), then kept in one secret gist on your account. Changes merge record by record, so edits on two devices are both kept. If the same record changed on both, the later edit wins. A new token can't open the old copy: turn sync off, delete the old "Chalkline sync" gist, and turn it on again on the device with your latest log.

## Friends

One person runs `npm run server` (needs Node 22.13 or newer). Everyone enters that computer's address, such as `http://192.168.1.20:8787`. Traffic is not encrypted on plain HTTP, so keep it on a network you trust or put it behind HTTPS. Weekly points are reported by each app, so this is for friends, not strangers.

## Work on it

`npm run dev`, `npm test`, `npm run build && npm run e2e`, and `xvfb-run -a node e2e/desktop.cjs` for the laptop app. The browser tests need `playwright`.

| folder | what is in it |
| --- | --- |
| `src/lib` | scoring, plans, food parser, posture maths, coach, storage |
| `src/screens` | one file per screen |
| `electron` | laptop shell and focus lock |
| `android`, `ios` | phone shells |
| `server` | optional friends server |

## Third-party files

`public/pose` holds Google's MediaPipe pose model and runtime, unmodified, under the Apache License 2.0 (https://github.com/google-ai-edge/mediapipe). The Bricolage Grotesque font (SIL Open Font License) and other libraries are installed from npm under their own licenses.
