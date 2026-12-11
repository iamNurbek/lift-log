# Lift Log

A phone-first workout log. Pick a day, pick the session you're actually doing, and log weight and reps for every set, with last time's numbers right there to beat.

![Lift Log on a phone, showing Monday's Chest & Back A session with two sets logged](docs/screenshots/day-view.png)

**Live demo:** [iamnurbek.github.io/lift-log](https://iamnurbek.github.io/lift-log/)

**Status:** version 1 is built, tested and live.

## Contents

- [Tech stack](#tech-stack)
- [Features](#features)
- [Run locally](#run-locally)
- [What I learned](#what-i-learned)
- [Challenges I ran into](#challenges-i-ran-into)
- [License](#license)

## Tech stack

| Area         | Choice                                                |
| ------------ | ----------------------------------------------------- |
| App          | React + TypeScript (strict mode), built with Vite     |
| Styling      | Tailwind CSS, with design tokens defined in one place |
| Tests        | Vitest and React Testing Library                      |
| Code quality | ESLint and Prettier                                   |
| Storage      | `localStorage` behind an adapter interface            |
| Automation   | GitHub Actions for CI and Pages deploys               |

## Features

**Logging**

- Monday-to-Sunday week strip with a jump-to-date picker
- A weekly plan that fills in each day's session, which you can switch when plans change
- Per-set weight and reps inputs built for one-handed use between sets
- Optional cardio block and notes on any day

**Progress**

- A "last time" line for each exercise, plus last session's numbers as placeholders
- A progression hint when you've hit the top of the rep range on every set

**Data and display**

- Autosave, including when the phone locks mid-workout
- JSON export and import for backups
- Light and dark themes that follow the system setting

## Run locally

Requires Node 20.19+ or 22.12+.

```bash
git clone https://github.com/iamNurbek/lift-log.git
cd lift-log
npm install
npm run dev
```

Other scripts: `npm run build`, `npm run test`, `npm run lint`, `npm run typecheck`.

## What I learned

- Dates are stored as local `YYYY-MM-DD` strings built from the date parts. `toISOString()` uses UTC, so in New York it returns tomorrow's date after about 7 pm.
- Storage sits behind a small interface. Components won't touch `localStorage` directly, so a real backend can replace it later without changing the UI.

## Challenges I ran into

Things that tripped me up while building this, and what I did about them.

### A workout that landed on tomorrow

A workout logged at 11:30 pm showed up under the next day. `toISOString()` converts to UTC first, which is already tomorrow in New York by then. I now build the date string from the local year, month and day. The tests run with the timezone forced to New York, because CI runs in UTC and would never show the bug.

### The newest TypeScript broke my linter

TypeScript 7 installed fine, but the lint plugin only supports versions below 6.1, and npm refused the install. I pinned TypeScript to 6.0 instead of forcing it with `--legacy-peer-deps`. I'll move up once the plugin supports 7.

### Random IDs inside a reducer

Adding an exercise needs a random ID. Generating it inside the reducer meant the same input gave different output, which made tests awkward. Now the caller creates the ID and passes it in, so the reducer always returns the same result for the same input. Switching sessions works the same way.

### Merging a pull request too early

I merged a PR after the first commit on a branch, so the next pushes had nowhere to go and I needed a second PR. Pushing a branch doesn't open a PR by itself. I now open one only when a branch is finished.

### Overwriting GitHub's starter commit

I created the GitHub repo with an auto-generated README, so its history didn't match my local repo. I checked that the remote held nothing worth keeping, then force-pushed once. Next time I'll create the remote repo empty.

## License

[MIT](LICENSE)
