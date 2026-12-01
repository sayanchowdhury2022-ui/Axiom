# Axiom
**Study planning and progress tracking** · PRIMEX Studio

[Open Axiom](https://axiom-primex-study.chowdhurysayan2026.chatgpt.site)

Axiom brings exam deadlines, syllabus planning, focus sessions, and study history into a single workspace. It connects the work a student does each day with what remains before an exam.

## Engineering overview

- **Progress calculation.** Completion is derived from leaf-level syllabus items. A chapter with two subtopics, one complete, reports 50% without counting the chapter twice.
- **Data integrity.** The workspace model validates dates, record identifiers, and references. The recovery path can clear broken references without discarding otherwise valid study records.
- **Time tracking.** Calendar-day calculations drive countdowns and streaks; elapsed-time calculations support focus sessions and stopwatch mode.

## Repository scope

This repository contains the JavaScript workspace model and its tests, not the hosted interface or sync service. To review the model locally with Node.js 24:

```sh
node --test model.test.mjs
```
