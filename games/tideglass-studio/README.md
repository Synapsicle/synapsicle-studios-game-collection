# Tideglass Studio prototype

A small browser-first HTML, CSS, and JavaScript prototype for the one-way Past-to-Future information-transfer tutorial.

## Run it

Open `index.html` in a modern browser. No build step, account, or network service is required. This slice is session-only: badge edits and play runs reset when the page is closed or refreshed.

## Check the rules engine

With Node.js installed, run:

```sh
node test-engine.js
```

The smoke checks cover role-view privacy, message order, the six-move route, undertow and failure, badge-swap constraints, retry/reset behavior, and all nine forecast pairs.
