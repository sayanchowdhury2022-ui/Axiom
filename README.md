# Axiom

**Study planning and progress tracking · PRIMEX Studio**

[Open Axiom](https://axiom-primex-study.chowdhurysayan2026.chatgpt.site) · [Workspace model](model.js) · [Tests](model.test.mjs)

[Web source v5 (.zip)](axiom-v5-source.zip) · [What’s included and how to run the checks](SOURCE-RELEASE.md)

Axiom connects exam deadlines to the work that remains. Use it to structure a syllabus, run focus sessions, and review study history. The workspace opens without signing in; sign in only if you want to sync it.

## Engineering decisions

| Problem | Implementation |
| :--- | :--- |
| A progress percentage can double-count a chapter and its subtopics. | Completion is calculated from leaf-level items. If one of a chapter’s two subtopics is complete, the chapter shows 50%. |
| Restored workspaces can contain missing references. | The model validates dates, identifiers, and record links. Where possible, recovery clears invalid references without discarding otherwise valid study records. |
| Timers and exam deadlines use different measures of time. | Countdown and streak logic uses calendar days. Focus and stopwatch logic uses elapsed time. |

## Run the tests

Requires Node.js 24; there are no package dependencies. The suite includes 21 checks for progress, calendar boundaries, timer behavior, migration, and recovery.

```sh
node --test model.test.mjs
```

The small workspace model and its tests are browsable here. The v5 source ZIP separately includes the hosted interface and sync-route implementation, without hosting bindings, user data, or the separate Android project.
