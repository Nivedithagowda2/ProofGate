# DigniPath — AI/Data Science Build

Two frontend versions, one backend.

| | `DigniPath_AllInOne.html` | `DigniPath_Connected.html` |
|---|---|---|
| **Setup** | None — just open it | Needs the Python backend running |
| **AI logic runs in** | JavaScript, embedded in the file | Python (`ai-service/app.py`), called over real HTTP |
| **Batch upload / model registry / explainability / interview assistant / intent-behavior gap** | No | **Yes** |
| **Best for** | Quick demos, no install | Real data science work |

---

## ⭐ Option 1: All-in-One — zero setup

**File:** `DigniPath_AllInOne.html`

Double-click it. No install, no server. AI logic is JS embedded in the file.

---

## 🔗 Option 2: Connected — real backend, full feature set

**File:** `DigniPath_Connected.html`

Makes real network calls to the Python backend. Open DevTools → Network to
watch the requests happen.

### To run it

**Step 1 — Start the backend:**
```bash
cd ai-service
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```
Wait for `Application startup complete`.

**Step 2 — Open the frontend:**
Double-click `DigniPath_Connected.html`. Sidebar should show 🟢 **"Backend Connected"**.

If you get a `ValueError: source code string cannot contain null bytes`
error when starting uvicorn, a `.py` file got corrupted during
download/extraction — delete it and re-extract fresh from this zip (every
file in this zip has been verified byte-for-byte clean before packaging).

### What's in it

**Standard tabs** — Dashboard, Officer Queue, AI Pipeline, Analytics, Emergency — every score is a live network response.

**🧪 Batch & Models** — Model Registry, CSV batch upload (up to 500 rows), JSON/CSV export, per-row numeric SHAP-style explainability.

**🎤 Interview Assistant** — chat-style tool for the officer conducting/reviewing a verification interview:
- **Standard Verification Questions panel** — 8 real interview questions as one-click prompts (purpose of visit, trip duration, who you're staying with, return ticket, employment status, ties at home, prior travel history, funding source). Click one to post it in the chat, then type the applicant's actual answer below.
- Fill in known profile fields (trip duration, employment status, family ties at home vs. destination, return ticket, property, prior compliance), type the applicant's stated answer, get back: detected purpose, a **Tie Strength score** (0–100), flagged risk patterns with plain-language reasoning, and suggested follow-up questions.
- **Distinguishes officer meta-questions from applicant answers** — if you type something like "what should I ask?" instead of pasting the applicant's response, it now recognizes that and gives you a helpful pointer instead of running a meaningless analysis on it.
- Multi-turn — keep sending new answers as the interview progresses.

This is explicitly **decision-support for the officer's questioning**, not a
script for applicants and not grounds for denial on its own.

**🧭 Intent-Behavior Consistency** *(new — appears automatically in the AI Pipeline tab)* — a second intent-centric check, this one running on every case in the main pipeline, not just the dedicated interview chat. It compares the *stated* intent (from IntentSense™) against *behavioral/profile signals* — prior rejections, document status, biometric status — and flags when they diverge. Example: someone stating a low-commitment purpose like "tourism" while having suspicious documents and repeat prior rejections gets flagged as a consistency gap, with the specific reasoning spelled out. Shown as a color-coded consistency bar (HIGH/MEDIUM/LOW) plus the divergence reasons, right below the IntentSense™ classification.

### Bug fixes in this round

Two real issues were found and fixed in `models/interview.py`:
1. **Family-relation keywords were too narrow** — "my parents," "my mother," etc. weren't recognized as a family-visit purpose (only "sibling," "brother," "family" etc. were). Expanded the keyword list to cover parents, spouse, children, and extended family.
2. **Date/specificity detection was too literal** — a statement like "going July 30" was flagged as vague because the code only looked for the literal word "date," not an actual date. Replaced with a proper detector that recognizes real dates (month names, numeric formats), named relations, and booking-related language as genuine specifics.

A third fix is in `DigniPath_Connected.html`: the chat now detects when the officer is asking the *assistant* a question (e.g. "what should I ask?") versus pasting the *applicant's* answer, and responds with guidance instead of running the analyzer on it.

---

## 🛠 The backend on its own

```
ai-service/
├── app.py                 ← FastAPI app (run this)
├── requirements.txt
├── demo_cases.json        ← 100 demo applicants
└── models/
    ├── intent.py           ← IntentSense™ NLP classifier + Intent-Behavior Gap detector
    ├── fraud.py             ← Fraud detection & risk scoring
    ├── readiness.py         ← Case readiness scoring
    ├── emergency.py         ← Emergency signal detection
    └── interview.py         ← InterviewSense™ pattern analysis
```

### Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/ai/cases` | All demo cases, live from disk |
| POST | `/ai/intentsense` | NLP intent classification |
| POST | `/ai/fraud` | Fraud / risk index (0–99) |
| POST | `/ai/readiness` | Case completeness score |
| POST | `/ai/emergency` | Emergency signal detection |
| POST | `/ai/interview` | InterviewSense™ pattern analysis |
| POST | `/ai/pipeline` | Full 5-stage pipeline — now also runs the Intent-Behavior Gap check automatically and includes it in the response under `stages.intent_behavior_gap` |
| POST | `/ai/explain` | Unified numeric SHAP-style breakdown |
| POST | `/ai/batch` | Bulk pipeline run (up to 500 cases) |
| GET | `/ai/models` | Model registry — version/status per module |
| GET | `/ai/analytics` | Aggregate dashboard stats, computed live |
| GET | `/docs` | Swagger interactive API docs |

### Model versioning

Every AI response includes a `model_info` block from `MODEL_REGISTRY` in
`app.py`. Both `interviewsense` and `intent_behavior_gap` are registered
there alongside the original four modules.

### Where to plug in trained models

Each module lives in its own file under `models/`, one function per module
taking structured input and returning a score + explanation breakdown.
Swapping a module means replacing that function's body — the input/output
contract doesn't change, so the frontend doesn't need updates.

---

## ⚖️ Policy notice

All AI outputs in this prototype are **decision-support only**. No legal
immigration status is granted, denied, or determined by this system. Final
authority rests exclusively with authorised government officers. The
Interview Assistant and Intent-Behavior Consistency check specifically:
they explain what answer/profile patterns typically prompt further officer
questioning, they do not determine outcomes, and neither is intended for
use by applicants to construct answers.
