# AI Interview Bot Diagrams

These diagrams are based on the current code in this repository.

## 1. ER Diagram

This shows the main MongoDB data model.

```mermaid
erDiagram
    USER ||--o{ INTERVIEW : creates
    USER ||--|| PARSED_RESUME : embeds
    INTERVIEW ||--o{ MESSAGE : embeds
    INTERVIEW ||--|| FEEDBACK : embeds

    USER {
        ObjectId _id
        string name
        string email
        string password
        date createdAt
        date updatedAt
    }

    PARSED_RESUME {
        string resumeText
        string[] skills
        string[] projects
        string[] experience
        string fileName
        date uploadedAt
    }

    INTERVIEW {
        ObjectId _id
        ObjectId userId
        string resumeText
        string[] questions
        string[] answers
        string topic
        string difficulty
        number score
        string status
        number durationSeconds
        date createdAt
        date updatedAt
    }

    MESSAGE {
        string role
        string content
        date createdAt
    }

    FEEDBACK {
        string[] strengths
        string[] weaknesses
        string[] suggestions
        string summary
    }
```

## 2. UML/Class Diagram

This shows how the main backend and frontend parts connect.

```mermaid
classDiagram
    class ReactApp {
      App.jsx
      ProtectedRoute
      Pages
    }

    class ApiClient {
      +setAuthToken(token)
      axios instance
    }

    class AuthService {
      +register(payload)
      +login(payload)
    }

    class ResumeService {
      +uploadResume(file)
    }

    class InterviewService {
      +startInterview(payload)
      +answerInterview(payload)
      +getInterviewResult(interviewId)
      +getHistory()
    }

    class VoiceService {
      +transcribe(audioBlob)
      +speak(text)
    }

    class AuthRoutes
    class ResumeRoutes
    class InterviewRoutes
    class VoiceRoutes

    class AuthController {
      +register()
      +login()
    }

    class ResumeController {
      +uploadResume()
    }

    class InterviewController {
      +startInterview()
      +answerInterview()
      +getInterviewResult()
      +getInterviewHistory()
    }

    class VoiceController {
      +transcribeVoice()
      +speakText()
    }

    class AuthMiddleware {
      +protect()
    }

    class User {
      name
      email
      password
      parsedResume
      +comparePassword()
    }

    class Interview {
      userId
      resumeText
      questions
      answers
      messages
      topic
      difficulty
      feedback
      score
      status
      durationSeconds
    }

    class ResumeParserService {
      +parseResumeFile(file)
    }

    class AIService {
      +generateQuestionsFromResume(resumeText)
      +generateNextInterviewTurn(input)
    }

    ReactApp --> ApiClient
    ApiClient --> AuthService
    ApiClient --> ResumeService
    ApiClient --> InterviewService
    ApiClient --> VoiceService

    AuthService --> AuthRoutes
    ResumeService --> ResumeRoutes
    InterviewService --> InterviewRoutes
    VoiceService --> VoiceRoutes

    AuthRoutes --> AuthController
    ResumeRoutes --> AuthMiddleware
    ResumeRoutes --> ResumeController
    InterviewRoutes --> AuthMiddleware
    InterviewRoutes --> InterviewController
    VoiceRoutes --> AuthMiddleware
    VoiceRoutes --> VoiceController

    AuthController --> User
    ResumeController --> User
    ResumeController --> ResumeParserService
    InterviewController --> Interview
    InterviewController --> AIService
    VoiceController --> AIService
    Interview --> User
```

## 3. Quick Reading Guide

- `User` is the main account collection.
- `parsedResume` is embedded inside `User`, not stored as a separate MongoDB collection.
- `Interview` belongs to one `User` through `userId`.
- `messages` and `feedback` are embedded inside `Interview`.
- Resume upload updates the user document.
- Interview start and answer flows create and update interview documents.
- Voice endpoints are protected and support transcription and speech generation.

## 4. Simplified Flow

```mermaid
flowchart LR
    A[React UI] --> B[Axios API Client]
    B --> C[Express Routes]
    C --> D[Auth Middleware]
    D --> E[Controllers]
    E --> F[Mongoose Models]
    E --> G[Resume Parser Service]
    E --> H[Gemini AI Service]
    F --> I[(MongoDB)]
```
