# Axiom · v5 web source

[Download the source snapshot](axiom-v5-source.zip)

The snapshot comes from commit `4ea2fc9ac52f1a877648e98412604ad42dcdc799`, identified by the successful ChatGPT Sites v5 deployment record. All 133 included source files match that revision byte for byte. The archive is intended for reading and local testing, not as a turnkey copy of the hosted app.

## Inside the archive

- `source/app/`: the application and route entry points.
- `source/tests/`: regression tests.
- `source/README.md`: the original framework and development notes.
- `EXCLUDED.txt`: tracked files deliberately left out, such as private hosting bindings, generated files, and internal notes. The separate Android worktree is outside this web-source release.

The archive contains no deployment credentials, Git history, or user records. The snapshot does not grant an open-source license. Existing notices for third-party material are preserved.

## Verified for this release

48 model, workflow, first-task and service-worker assertions passed.

No production accounts, mobile devices, or separate hosted deployment were verified in this release check.

**Archive SHA-256:** `43a7e30250c5f2ea9812054d97b5ed4f54ab06001d214656e3a1e6e066572bc9`
