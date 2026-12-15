# Lliuraments CLI

Minimal Node.js command-line program for the Lliuraments data.

## Requirements

- Node.js 20 or higher
- No dependencies, no web server

## Run

```bash
cd cli
npm start
```

## Ask a question

Pass your question as an argument:

```bash
npm start -- "Quantes pràctiques té pendents Anna?"
```

The `--` separates npm's own arguments from the ones your program receives.
The program reads its configuration from `settings.env` (see `settings.env.example`).
