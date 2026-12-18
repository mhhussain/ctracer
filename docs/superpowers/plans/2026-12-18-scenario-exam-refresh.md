# Scenario-based exam refresh (2026-12-18)

Goal: bring ctracer in line with the current CCA-F (exam code CCAR-F) exam guide and give the Practice Exam the
"scenario, then several questions" structure used by the real exam and by aicertguides.com.

## What changed since the last refresh (July 2026)

- Official domain order and weights: D1 Agentic Architecture & Orchestration 27%, D2 Tool Design & MCP Integration 18%,
  D3 Claude Code Configuration & Workflows 20%, D4 Prompt Engineering & Structured Output 20%, D5 Context Management &
  Reliability 15%. ctracer had D2/D3/D4 in a different order (Claude Code, Prompt, Tools) and old unofficial topic lists.
- The guide defines 30 task statements (1.1-1.7, 2.1-2.5, 3.1-3.6, 4.1-4.6, 5.1-5.6). These replace ctracer's topic lists.
- Item types: single answer (4 options) and multiple response ("choose 2" / "choose 3" from 5 options).
- Every question hangs off one of six scenario archetypes; each sitting shows 4 scenarios.
- Scaled score 100-1000, 720 to pass, per-domain points weighted by domain share. Fee $125, Pearson VUE, valid 12 months.
  Guide v1.1 (Nov 2026) changed only registration/ID/support details for this exam.

## Research inputs (private, not committed)

Paraphrased notes in the project folder: 30 lessons + quick reference + glossary, and question-by-question notes for
mocks 1-4 (240 items, 17 scenarios). Used for coverage, difficulty and format only. All repo content is original:
new scenarios, questions, options and explanations written for ctracer.

## Data model (bank v2)

`data/examBank.v2.mjs` (source of truth) exports `SCENARIOS`, `PAPERS`, `QUESTIONS`, `TASK_STATEMENTS`, `DOMAINS_V2`.

- Scenario: `{ id, archetype (one of the 6), title, setup, systems[], constraints[] }`
- Paper: `{ id: 'p1'..'p5', title, scenarioIds[4] }`
- Question: `{ id, paperId, scenarioId, order, domain: 'd1'..'d5', task: '1.4', type: 'single'|'multi', select: 1|2|3,
  situation, prompt, options[4|5]: { text, why }, correct: [indices], explanation, docsNote? }`
- Per paper: 60 questions, domain split 14/11/12/12/11, about 6 multi-select items, 4 scenarios in order.
- Old 60-question bank moves to `data/legacy/` (kept for history, no longer served).

## Exam flow and UI

- Hub: choose a paper (Mock 1-5) and a mode (Practice: untimed, instant feedback; Timed: 120 min, sign-in, leaderboard).
- Runner: collapsible scenario panel above each question, scenario header when a new scenario starts, task statement
  label, "Choose N" hint and checkboxes for multi-select, question map grouped by scenario.
- Scoring: all-or-nothing for multi-select; scaled score = sum over domains of (weight x domain percent) x 1000;
  pass at 720. Percent correct still stored for the leaderboard.
- Results: scaled score, per-domain points, then a question-by-question review (scenario, your answer, correct answer,
  why it is right, why each other option is wrong, task statement), with "missed only" filter.
- Older attempts (bank v1) are relabelled to the new domain order when read.

## Learn content

- `web/src/data/index.js`: CERT facts, DOMAINS with official order, weights and 30 task statements (summary, key rules,
  anti-patterns, exam tips), six scenario archetypes, decision rules and traps for Key Concepts, glossary terms.
- Screens: Exam Blueprint (facts, scenarios, item types, scoring), Domain Deep Dive (task statements), Key Concepts
  (decision rules, traps, glossary). Study plan / courses keep their content with domain tags remapped.

## Backend and CI

- Functions read the bank from `functions/bank.json`, generated from the source file and deployed with the functions on
  merge to main. This removes the manual Firestore seeding step.
- Preview problem: PR previews call the live functions, which still serve the old bank until merge. Preview builds set
  `VITE_EXAM_SOURCE=bundled` so the preview runs both modes from the bundled bank in the browser (leaderboard posting off
  in that mode). Production builds keep server-side keys and scoring.
- Tests: bank validator (counts, splits, ids, scenario links, multi-select rules, task coverage), functions scoring tests,
  web tests for runner, multi-select, scoring and review.

## Out of scope / follow-ups

- Mobile (Flutter) app content (`mobile/lib/data/content.dart`) - separate PR.
- Mock 5 on aicertguides.com was not opened (needs a new sitting on the owner's account).
