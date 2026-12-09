# personal-sh — MVP requirements

Living document: update it whenever requirements, decisions or status change.

- **Source:** requirements from the PM, clarified in conversation on 2026-11-29
- **Last updated:** 2026-12-09

## Goal

Each day, give the user **5 outfit suggestions** that suit **what they're doing that day** (work or leisure),
**the weather**, and **who they are** (their profile).

## Inputs

### 1. Profile

Collected during **onboarding** after the first login, and editable at any time on the **Profile** page
(the same fields in both places).

| Field          | Values                                                                                                   | Status   |
| -------------- | -------------------------------------------------------------------------------------------------------- | -------- |
| Clothing style | One or more of: casual, smart casual, formal, streetwear, sporty, minimalist, classic, bohemian, vintage | ✅ Built |
| Sex            | Female, male, other                                                                                      | ✅ Built |
| Date of birth  | Picked with a date picker; the user must be 13–120 years old                                             | ✅ Built |
| Height         | 50–250 cm                                                                                                | ✅ Built |
| Weight         | 20–300 kg                                                                                                | ✅ Built |

**Acceptance criteria**

- After logging in for the first time, the user is taken through onboarding to fill in their profile.
- Every onboarding answer can later be changed on the Profile page, and changes are saved to their account.
- Onboarding asks the same questions as the Profile page, over 4 steps: style, then sex and date of birth, then height and
  weight, then the suggestion schedule (see 2).
- Every question is optional, and **Skip** finishes onboarding straight away with whatever was answered.
  _(Built this way until the PM answers open question 5.)_
- Onboarding is shown only once: finishing or skipping it marks it as done on the user's account.
- Users who already had profile data before onboarding existed don't see it.

### 2. Suggestion schedule

For each day of the week the user chooses **Work**, **Leisure** or **Off** (no suggestions that day).
It's part of onboarding (the last step) and of the Profile page.

```
Mon  [Work] Leisure  Off        Fri  [Work] Leisure  Off
Tue  [Work] Leisure  Off        Sat   Work [Leisure] Off
Wed   Work  Leisure [Off]       Sun   Work  Leisure [Off]
Thu  [Work] Leisure  Off
```

**Acceptance criteria**

- Each of the 7 days is **Work**, **Leisure** or **Off**.
- The week is shown starting on Monday.
- The schedule is set in onboarding, saved to the user's account, and can be changed at any time on the Profile page.
- New users start with **weekdays = Work** and **the weekend = Leisure**, so skipping onboarding still gives a usable
  schedule.

### 3. Weather forecast

Today's forecast where the user is. It comes from [Open-Meteo](https://open-meteo.com) (free, no API key), and
the location comes from the **phone**.

- The app asks for location permission ("while using the app" only), explaining why first.
- The app sends the coordinates to our API, which rounds them to about 1 km, asks Open-Meteo, and caches the
  result for an hour per place.
- The app also sends the location to be **saved**: only the latest one per user, rounded to about 10 km. The
  overnight suggestions job uses it for the next day's weather (see Daily outfit suggestions).
- The forecast covers the whole day in the place's own time zone: low and high, "feels like" low and high,
  conditions (e.g. "Drizzle"), chance of rain, wind and UV.
- The Home screen shows a **Today** card: the day type from the schedule (Work day, Leisure day or Day off) and
  the forecast.

**Acceptance criteria**

- The user is told why the location is needed before the system permission prompt appears.
- If permission is refused, the app still works, and the Today card explains how to allow it (or opens
  Settings if it can't ask again).
- If the forecast can't be loaded, the card says so and offers to try again.
- The app credits Open-Meteo ("Weather data by Open-Meteo.com"), as its licence (CC BY 4.0) requires.

**Limits**

- Open-Meteo's free tier is for **non-commercial use** only. If the app charges money or shows ads, it needs a
  paid plan (or another service, such as Apple WeatherKit).
- The overnight job uses the location from the last time the app was opened, so if the user has travelled
  since, the suggestions are for the weather where they were.

## Outputs

### Daily outfit suggestions

On each day the user has switched on, the app shows **5 outfit suggestions**, valid **for the whole day**.

They are based on:

1. **The occasion** for that day (work or leisure), from the schedule
2. **The weather forecast** for that day
3. **The user's profile**

**Acceptance criteria**

- On a day that is switched on, the app shows exactly 5 outfit suggestions.
- The same 5 suggestions are shown all day (they don't change when the app is reopened).
- Suggestions match that day's occasion: work-appropriate on work days, leisure on leisure days.
- Suggestions suit the forecast (e.g. warm layers when cold, waterproofs when rain is expected).
- Suggestions reflect the profile (e.g. chosen styles, sex, body measurements).
- On a day that is switched off, no suggestions are shown.

**How it works**

- Each suggestion is **text**: a short title, then the top, the bottom (or a dress), shoes, outerwear and extras
  (e.g. an umbrella), and one sentence on why it suits the day.
- They are written by a small **AI language model running on our own server** (Ollama, CPU only): free, with no
  usage limits, and the profile never leaves the server. The model is told the occasion, the forecast, and the
  user's sex, age, height, weight and styles; never their name, email or location.
- A **job on the server runs at 00:01 every day** (UK time). For each user it gets the forecast for their **last
  known location** and writes that day's suggestions. Users with no known location yet (they've never opened
  the app with location allowed), and users whose day is off, get none that day.
- Opening the app only **reads** the saved suggestions; it never starts writing them. No notification.
- A new user sees suggestions from the day after they first open the app with location allowed. Until then the
  card explains when they'll appear.
- If the server was down at 00:01 (or restarted while the job was running), it catches up when it starts.
- Changing today's occasion during the day doesn't rewrite today's suggestions; the change applies from the
  next day it affects.
- If writing a user's suggestions fails, the card says so, and the job tries again the next time it runs.
- To run the job by hand on the server: `docker compose exec api npm run suggestions:now`.

**Limits**

- On the home server's old CPU, a day's suggestions take about **1½ minutes** per user, one user at a time, so
  100 users would take about 2½ hours. Fine for now; many more would need a faster machine or a hosted AI
  service.
- "Today" is the UK date for everyone. Users far from the UK would get suggestions written at 00:01 UK time.
- A small model can occasionally suggest something odd. Quality could improve with a bigger model (slower) or a
  hosted service (costs money, or free tiers with tight limits).

## Other requirements

### Login animation

When the user logs in, the screen shows an animation of clothes hanging on a rack, with the sound of hangers
knocking against each other and the rack.

- Needs animation and sound assets — see open question 8.
- Playing sound needs a native module (`expo-audio`), so a new development build.

## Open questions

Answered questions move to the decisions log; their numbers aren't reused.

| #   | Question                                                                                                                                                                        | For |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| 5   | Are all profile fields optional? Should onboarding be skippable and finishable later?                                                                                           | PM  |
| 8   | Who provides the login animation and sound, and does it play on every app open or only after logging in? Can it be skipped? Should the sound respect the phone's silent switch? | PM  |
| 9   | Can the user give feedback on suggestions (like/dislike, ask for a different one)?                                                                                              | PM  |
| 10  | Any "clothing preferences" beyond style, e.g. sizes, colours, fit, budget, brands?                                                                                              | PM  |

## Decisions log

| Date       | Decision                                                                                                                                                                                              |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-29 | "Number of suggestions per week" and "occasion" are one setting: the user picks days of the week, and an occasion (work/leisure) for each.                                                            |
| 2026-11-29 | Onboarding and the Profile page edit the same data.                                                                                                                                                   |
| 2026-11-29 | MVP output: 5 outfit suggestions per day, valid for the whole day, based on occasion, weather and profile.                                                                                            |
| 2026-11-29 | 5 suggestions on each day that's switched on; none on days that are off. (Was open question 1.)                                                                                                       |
| 2026-11-29 | Onboarding: shown once after the first login; all questions optional; Skip finishes it; finishing or skipping marks it done. Provisional until open question 5 is answered.                           |
| 2026-12-03 | Suggestion schedule: each day is Work, Leisure or Off; set in onboarding (last step) and on the Profile page, not a separate Settings page.                                                           |
| 2026-12-03 | New users' schedule defaults to weekdays = Work, weekend = Leisure. (Was open question 6.)                                                                                                            |
| 2026-12-03 | The weather location comes from the phone (location permission), not a home town in the profile. (Was open question 2.)                                                                               |
| 2026-12-03 | Weather data from Open-Meteo for now: free with no key, but non-commercial only.                                                                                                                      |
| 2026-12-03 | Age is replaced by date of birth, chosen with a date picker, so it stays correct over time. Ages saved before this aren't kept.                                                                       |
| 2026-12-09 | A suggestion is text: top, bottom, shoes, outerwear and extras, with a short reason. (Was open question 3.)                                                                                           |
| 2026-12-09 | Suggestions are written by an AI model that must be free: a small open model running locally on the home server with Ollama. (Was open question 4.)                                                   |
| 2026-12-09 | Suggestions are written by a job at 00:01 (UK time) every day, for the weather at the user's last known location. No known location: no suggestions that day. No notification. (Was open question 7.) |
| 2026-12-09 | The phone's last known location is saved (one per user, rounded to about 10 km), for the overnight job. This replaces "the location isn't stored" from 2026-12-03.                                    |

## Status

| Area                      | Status                      |
| ------------------------- | --------------------------- |
| Profile page and API      | ✅ Done                     |
| Onboarding flow           | ✅ Done                     |
| Suggestion schedule       | ✅ Done                     |
| Weather forecast          | ✅ Today's forecast on Home |
| Daily outfit suggestions  | ✅ Done (local AI model)    |
| Login animation and sound | ⬜ Not started              |

## Not in the PM's requirements (ideas)

- **Selfies:** take selfies and keep a history on the server, grouped by month. Architecture discussed, not
  built.
- **Use the app outside the home network** (e.g. on 5G): ✅ done on 2026-12-04. The API is published over HTTPS
  through Tailscale Funnel (`https://kitchenserver.tail0f7018.ts.net/`), with no ports opened on the router.
