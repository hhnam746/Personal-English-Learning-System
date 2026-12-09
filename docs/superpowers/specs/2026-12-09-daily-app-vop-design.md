# VOP Recall — Daily App Comprehensive Upgrade Design Spec

**Date:** 2026-12-09  
**Status:** Approved  
**Target Stack:** React 19 + TypeScript + Vite + Tailwind + Zustand + TanStack Query + Supabase (Auth, PostgreSQL, RLS, RPC) + Vercel + PWA

---

## 1. Problem Statement & Current Gaps

1. **Broken Cloud Persistence in Production:** Although Supabase Auth and PostgreSQL schema (`database/supabase_full_bootstrap.sql`) are deployed, all frontend feature services (`dashboard/services.ts`, `vocabularies/services.ts`, `flashcards/services.ts`, `practice/services.ts`, `progress/services.ts`, `dictionary-lookup.tsx`) still call `/api/...` via Axios. Because `VoP_FE/vercel.json` rewrites `/(.*)` to `/index.html`, production API calls receive HTML instead of JSON.
2. **Missing Daily Habit Infrastructure:** No persistent daily goal tracker, XP leveling, streak freeze shield, hourly Golden Time forecast, or browser/calendar reminders.
3. **High-Friction Vocabulary Entry:** Dictionary lookup relies on `/api/dictionary/entries` (unavailable in serverless mode), forcing manual data entry without automatic IPA/Furigana/meaning/example/image enrichment or bulk import.
4. **Incomplete Multi-Modal & Mobile Experience:** Pronunciation speaking practice (micro speech check), 4-rating FSRS-lite flashcard review, Leech ("hay quên") detection, and installable PWA mobile support are missing.

---

## 2. Architecture Overview (Client-Direct Supabase + Atomic SQL)

Replace `/api/*` REST dependencies with a pure serverless data architecture using `@supabase/supabase-js` protected by PostgreSQL Row-Level Security (`auth.uid()`) and atomic helper updates:

- **Direct Supabase Client Queries:** CRUD for `vocabularies`, `vocabulary_meanings`, `vocabulary_examples`, `learning_progress`, `practice_sessions`, `session_words`, `exercise_attempts`, `flashcard_reviews`, `user_daily_profiles`, and `daily_activity_logs`.
- **Resilient Offline Layer:** Local-first fallback queue in `localStorage` caches recent vocabularies and queues failed mutations when offline, automatically flushing on reconnect (`window.addEventListener('online', ...)`).
- **Schema Consistency Fix:** Keep `learning_progress` backward-compatible with `vocabulary_id` as unique per user while also tracking `meaning_id`, FSRS-lite parameters (`ease_factor`, `interval_hours`, `reps`, `lapses`), and language filtering via `vocabularies.language`.

---

## 3. Detailed Component Design

### 3.1 Database Upgrade (`database/supabase_daily_app_upgrade.sql`)
1. **Alter `learning_progress`:**
   - Add `meaning_id uuid REFERENCES vocabulary_meanings(id) ON DELETE SET NULL`
   - Add `ease_factor numeric(4,2) NOT NULL DEFAULT 2.50`
   - Add `interval_hours integer NOT NULL DEFAULT 0`
   - Add `reps integer NOT NULL DEFAULT 0`
   - Add `lapses integer NOT NULL DEFAULT 0`
2. **Create `user_daily_profiles`:**
   - `user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`
   - `daily_goal_words integer NOT NULL DEFAULT 10`
   - `xp_total integer NOT NULL DEFAULT 0`
   - `current_streak integer NOT NULL DEFAULT 0`
   - `longest_streak integer NOT NULL DEFAULT 0`
   - `streak_freezes integer NOT NULL DEFAULT 1`
   - `last_study_date date`
   - `reminder_hour smallint NOT NULL DEFAULT 20`
   - `preferred_language varchar(10) NOT NULL DEFAULT 'en'`
   - `updated_at timestamptz NOT NULL DEFAULT now()`
   - RLS policy: `auth.uid() = user_id`
3. **Create `daily_activity_logs`:**
   - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
   - `user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
   - `study_date date NOT NULL`
   - `words_reviewed integer NOT NULL DEFAULT 0`
   - `words_learned integer NOT NULL DEFAULT 0`
   - `correct_count integer NOT NULL DEFAULT 0`
   - `total_count integer NOT NULL DEFAULT 0`
   - `flashcard_reviews integer NOT NULL DEFAULT 0`
   - `completed_sessions integer NOT NULL DEFAULT 0`
   - `xp_earned integer NOT NULL DEFAULT 0`
   - Unique index `(user_id, study_date)`
   - RLS policy: `auth.uid() = user_id`
4. **Update `exercise_type` ENUM** safely to also allow `'picture_quiz'`, `'word_scramble'`, `'speech_check'` (or store rich mode inside `question_snapshot` JSON while keeping DB enum compatible). Keeping rich `mode` inside `question_snapshot` JSON AND extending the enum if safe ensures zero breaking DB constraints.

### 3.2 Hybrid Mochi 5-Tier + FSRS-lite SRS Engine (`src/lib/srs-engine.ts`)
Combines MochiMochi's intuitive 5 memory levels with FSRS-lite adaptive intervals:
- **Level 0 (Chưa học):** Ready to learn immediately.
- **Level 1 (Mới ghi nhớ):** Base interval 12h (or 4h if rated Hard).
- **Level 2 (Nhớ tạm):** Base interval 24h (1 day) * ease modifier.
- **Level 3 (Nhớ khá):** Base interval 72h (3 days) * ease modifier.
- **Level 4 (Nhớ bền):** Base interval 168h (7 days) * ease modifier.
- **Level 5 (Thành thạo):** Base interval 720h (30 days) * ease modifier.
- **Ratings:**
  - `again` / `forgotten`: Drop level `max(1, level - 2)` (or `1` if previously > 1), `lapses += 1`, `ease_factor = max(1.3, ease_factor - 0.2)`, schedule quick re-review in **10 minutes** (or 1 hour).
  - `hard`: Keep current level (or advance from 0 -> 1), `ease_factor = max(1.3, ease_factor - 0.15)`, 0.6x interval.
  - `good` / `remembered`: Advance `min(5, level + 1)`, `reps += 1`, standard level interval.
  - `easy`: Jump `min(5, level + 2)` if level <= 1 else `min(5, level + 1)`, `ease_factor = min(3.0, ease_factor + 0.15)`, 1.35x interval.
- **Leech Detection ("Từ hay quên"):** Flag `isLeech = lapses >= 3` so dashboard & library highlight problematic words for focused pronunciation/flashcard drill.

### 3.3 Daily Habit Loop & Golden Time Forecast
- **Daily Mission Card (`src/features/dashboard/components/daily-mission-widget.tsx`):**
  - Circular SVG ring progress (`todayWords / dailyGoalWords`), XP total + current Learner Rank (*Tân binh*, *Bền bỉ*, *Thông thái*, *Bậc thầy*), selectable goal (`5`, `10`, `20`, `30` words/day), and active Streak Freeze count (`❄️`).
  - Automatic Streak Freeze recovery logic: if `last_study_date` was 2 days ago and `streak_freezes > 0`, consume 1 freeze to preserve `current_streak` instead of resetting to 0; earn +1 freeze (cap 2) every 7-day milestone.
- **Golden Time Forecast & Reminders (`golden-time-widget.tsx`):**
  - Live countdown to next due batch (`nextDueAt`), hourly breakdown badge (*"Ngay bây giờ"*, *"Trong 3 giờ tới"*, *"Ngày mai"*), browser notification permission + test trigger, and downloadable `.ics` daily calendar reminder file.

### 3.4 Smart Dictionary Auto-Enrich & Bulk Topic Import
- **Client-Side Public API Enricher (`src/lib/dictionary-enrich.ts`):**
  - **English (`en`):** Query `https://api.dictionaryapi.dev/api/v2/entries/en/<term>` for IPA, audio MP3 URL, part of speech, English definitions, and examples; pair with MyMemory translation (`https://api.mymemory.translated.net/get?q=...&langpair=en|vi`) to suggest Vietnamese meaning.
  - **Japanese (`ja`):** Query Jisho public proxy / Wiktionary / MyMemory (`ja|vi`) + romaji/kana helpers (`wanakana`-style lightweight converter or API reading).
  - **Spanish (`es`) & Italian (`it`):** Query Free Dictionary / Wiktionary REST + MyMemory (`es|vi`, `it|vi`) for instant translation, IPA/reading, and example generation.
  - **Curated Fallback + Visual Hints:** Built-in fallback emoji/Unsplash curated visual lookup + ability for user to pick or paste custom `imageUrl`.
- **Upgraded `DictionaryLookup` & Bulk Importer (`src/features/vocabularies/components/bulk-import-dialog.tsx`):**
  - Instant search box using `dictionary-enrich.ts` (zero dependency on `/api/dictionary`).
  - **Bulk Paste Importer:** Paste `term | meaning | example` or CSV/tab lines from Notion/Sheets to import 5–100 words in one click.
  - **Topic Starter Decks:** Expand `STARTER_DECKS` with rich topic categories across `en`, `ja`, `es`, `it`, letting users preview & selectively import individual words or whole topics without duplicates.

### 3.5 Multi-Modal Active Recall (6 Modes + Speech Recognition)
Upgrade `PracticeWorkspace`, `QuestionForm`, and `FlashcardStudy`:
1. **`meaning_mcq`** — Choose meaning / choose word.
2. **`picture_quiz`** — Visual recall from `imageUrl` (or auto visual hint card).
3. **`listen_choose` & `listen_type`** — Web Speech API TTS (`audio-tts.ts`) or `audioUrl` playback with 0.75x slow-mode toggle.
4. **`fill_blank` & `word_scramble`** — Interactive letter/kana tile bank + contextual cloze sentence.
5. **`speech_check`** — Interactive **Pronunciation Check** using browser `SpeechRecognition` / `webkitSpeechRecognition` tuned to `en-US`, `ja-JP`, `es-ES`, `it-IT`, comparing spoken transcript (Levenshtein similarity) against target `term`, with graceful fallback if browser doesn't support mic recognition.
6. **4-Tier FSRS Flashcards (`flashcard-study.tsx`):**
   - Optional SRS update toggle (defaults ON so daily flashcards actually strengthen memory levels), keyboard shortcuts (`Space` flip, `1` Quên, `2` Khó, `3` Nhớ, `4` Quá dễ, `R` phát âm), audio autoplay toggle.
7. **Session Celebration Summary:** Displays XP earned, accuracy %, Streak update, and per-word SRS Level progression + next review schedule.

### 3.6 PWA & Daily Mobile Accessibility
- Add `VoP_FE/public/manifest.webmanifest` (app name *"VOP Recall"*, `#FD5F01` theme, standalone display, icon references).
- Add `VoP_FE/public/sw.js` (lightweight cache-first for static assets, network-first for HTML/API, safe registration in `main.tsx`).
- Add iOS/Android meta tags in `VoP_FE/index.html`.
- Ensure mobile bottom navigation covers all 5 core routes cleanly with thumb-friendly tap targets and quick `+ Thêm từ` action.

---

## 4. Verification Plan

1. **Database Migration:** Apply `database/supabase_daily_app_upgrade.sql` on live Supabase project `rylqsmypijhxstcqscur` via `supabase db query` and verify columns, tables, and RLS policies.
2. **Unit Tests:** Test SRS intervals, streak/freeze logic, and text similarity/speech matching (`pnpm --dir VoP_FE test`).
3. **Static Checks & Build:** Run `pnpm --dir VoP_FE typecheck`, `pnpm --dir VoP_FE lint`, and `pnpm --dir VoP_FE build`.
4. **Live End-to-End Verification:** Commit, push to GitHub, deploy to Vercel production (`vercel deploy --prod --yes`), and verify live HTTP 200, manifest/SW serving, and Supabase data roundtrip.
