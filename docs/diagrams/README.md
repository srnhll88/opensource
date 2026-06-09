# Architecture diagrams

Rendered PNG versions of the architecture diagrams from the project README. Use
these in slides, issues, blog posts, or grant/program applications where GitHub's
inline Mermaid rendering is not available.

Sources live in [`src/`](src/) as Mermaid (`.mmd`) files.

## Regenerating

Diagrams are rendered with [`@mermaid-js/mermaid-cli`](https://github.com/mermaid-js/mermaid-cli):

```bash
npm install -g @mermaid-js/mermaid-cli
for f in data-flow auth-flow notification-pipeline offline-sync-flow; do
  mmdc -i docs/diagrams/src/$f.mmd -o docs/diagrams/$f.png -b white -s 3
done
```

## Diagrams

### Data flow

The UI never talks to Supabase directly for feature data — every read and write
goes through local SQLite, and PowerSync replicates in the background.

![Data flow](data-flow.png)

### Offline-first sync flow

A write succeeds locally and updates the UI in 0ms whether or not the device is
online; PowerSync replays queued changes once connectivity returns.

![Offline-first sync flow](offline-sync-flow.png)

### Authentication flow

![Authentication flow](auth-flow.png)

### Notification pipeline

![Notification pipeline](notification-pipeline.png)
