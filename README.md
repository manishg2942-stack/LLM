# AI Interview Practice Web Application

A full-stack MERN interview practice app with resume upload, AI-driven interview sessions, optional voice support, and structured feedback.

## Features

- JWT-based authentication
- Resume upload for PDF and DOCX files
- Resume parsing with extracted skills, projects, and experience
- AI interview flow with resume-aware questions
- Topic selector for `DSA`, `Backend`, and `System Design`
- Difficulty selector for `Easy`, `Medium`, and `Hard`
- Chat-style interview UI
- Interview timer
- Structured final feedback with score, strengths, weaknesses, and suggestions
- Interview history stored in MongoDB
- Optional speech-to-text and text-to-speech endpoints

## Setup

```bash
npm run install:all
npm run dev
```

If you are using PowerShell and `npm` is blocked by execution policy, use `npm.cmd` instead.

Create these files before starting the app:

- `server/.env` from `server/.env.example`
- `client/.env` from `client/.env.example`

Frontend runs on `http://localhost:5173`.
Backend runs on `http://localhost:5000`.

## Environment Variables

### Server

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/ai-interview-practice
JWT_SECRET=replace_with_a_secure_secret
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
GEMINI_TRANSCRIBE_MODEL=gemini-2.5-flash
GOOGLE_APPLICATION_CREDENTIALS=
GOOGLE_CLOUD_PROJECT_ID=
GOOGLE_CLOUD_CLIENT_EMAIL=
GOOGLE_CLOUD_PRIVATE_KEY=
GOOGLE_TTS_VOICE_NAME=en-IN-Standard-A
GOOGLE_TTS_VOICE_CALM=en-IN-Standard-A
GOOGLE_TTS_VOICE_FRIENDLY=en-IN-Standard-C
GOOGLE_TTS_VOICE_STRICT=en-IN-Standard-B
COMPILER_PROVIDER=local
PISTON_API_URL=https://emkc.org/api/v2/piston
ONECOMPILER_API_URL=https://api.onecompiler.com/v1/run
ONECOMPILER_API_KEY=
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE_MB=8
```

### Client

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

## API Routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/resume/upload`
- `POST /api/interview/start`
- `POST /api/interview/answer`
- `GET /api/interview/result/:interviewId`
- `GET /api/interview/history`
- `POST /api/voice/transcribe`
- `POST /api/voice/speak`
- `GET /api/compiler/languages`
- `POST /api/compiler/execute`

## Notes

- PDF parsing uses `pdf-parse`.
- DOCX parsing uses `mammoth`.
- Voice recording uses the browser MediaRecorder API.
- Interview generation uses `GEMINI_API_KEY`.
- Voice transcription uses Gemini multimodal input.
- Text-to-speech uses Google Cloud Text-to-Speech via `POST /api/voice/speak`.
- Configure Google TTS either with `GOOGLE_APPLICATION_CREDENTIALS` or the inline Google Cloud credential env vars.
- Compiler execution defaults to `COMPILER_PROVIDER=local` and runs installed local runtimes like Node, Python, Java, C, and C++ when available.
- If local runtimes are missing, it falls back to `PISTON_API_URL`.
- You can switch to `COMPILER_PROVIDER=onecompiler` and use OneCompiler's paid API with `ONECOMPILER_API_KEY`.
- The backend uses environment variables for all secrets and API keys.
