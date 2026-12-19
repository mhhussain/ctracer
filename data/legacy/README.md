# Legacy question bank (v1)

The original 60-question bank, kept for reference only. Nothing loads it any more:
the app and Cloud Functions use the scenario banks in `data/exams/` (CCAR-F: `data/exams/ccar-f/`). Its domain ids
follow the old order (d2 Claude Code, d3 Prompt Engineering, d4 Tool Design & MCP);
the web app remaps attempts saved from this bank (`web/src/lib/attemptModel.js`).
The Firestore `exam_questions` collection it was seeded into is no longer read.
