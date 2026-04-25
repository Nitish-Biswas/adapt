# Adapt Learning Companion

Adapt is a MERN application for personalized semester revision. Students upload notes, get Groq-assisted topic extraction, take adaptive mock tests, and review progress analytics by subject.

## Quick Start

```bash
npm install
npm run dev
```

The client runs on `http://localhost:5173` and the API runs on `http://localhost:4000`.

## Environment

Copy `server/.env.example` to `server/.env` and configure values as needed.

The app works locally without Groq or AWS credentials. In that mode, note analysis and test generation use deterministic sample output, and uploads are represented by local metadata.
