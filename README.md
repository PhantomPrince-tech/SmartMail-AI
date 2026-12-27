# SmartMail AI 2.0

### AI-Powered Email Communication & Information Integrity System

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css&logoColor=white)
![Groq](https://img.shields.io/badge/Groq_API-F55036?style=for-the-badge)

## Overview

SmartMail AI is an intelligent email rewriting application that helps users communicate more effectively while reducing the risk of sensitive information exposure and unintended factual changes.

It combines Large Language Models (LLMs) with rule-based JavaScript validation to improve email tone, clarity, professionalism and information integrity.

## The Problem

AI-generated emails can introduce unintended changes to critical information.

For example, an AI model might accidentally rewrite a payment of ₹50,000 as ₹5,000 or modify an important deadline.

SmartMail AI addresses this problem through local data masking, automated validation and transparent change tracking.

## Key Features

### 1. AI-Powered Email Rewriting

- Rewrites emails according to the selected communication style.
- Supports professional, formal and casual tones.
- Adapts communication to the selected recipient.
- Generates relevant email subject lines.

### 2. Intelligent Tone Detection

- Identifies the emotional tone of the original email.
- Flags potentially aggressive or inappropriate expressions.
- Highlights language that may create communication risks.

### 3. AI Hallucination Firewall

A rule-based validation system that independently compares critical information before and after AI rewriting.

It checks for changes in:

- Dates and deadlines
- Financial amounts
- Email addresses
- Phone numbers
- Numerical values

The application disables its email copy button when a validation mismatch is detected.

### 4. Privacy Shield

Sensitive information is masked locally before the email is transmitted for AI processing.

- Local sensitive data detection
- Placeholder-based masking
- Placeholder integrity verification
- Local restoration of original values

### 5. Email Intelligence Dashboard

Provides a visual comparison between the original and rewritten email.

| Metric | Purpose |
|--------|---------|
| Professionalism | Evaluates workplace suitability |
| Politeness | Estimates respectful communication |
| Clarity | Evaluates readability and understanding |
| Communication Risk | Estimates potential negative perception |
| Information Integrity | Checks preservation of protected values |

### 6. Recipient Reaction Simulator

- Estimates how the recipient might perceive the email.
- Identifies potential communication risks.
- Provides actionable suggestions for improvement.

### 7. Visual Change Tracker

- Highlights added and removed words.
- Displays word-level differences.
- Explains significant language modifications.
- Helps users review AI-generated changes before copying.

## System Architecture

```mermaid
flowchart TD
    A[Original Email] --> B[Tone and Recipient Selection]
    B --> C{Privacy Shield Enabled?}
    C -->|Yes| D[Local Data Masking]
    C -->|No| E[Node.js and Express Backend]
    D --> E
    E --> F[Groq LLM API]
    F --> G[AI Generated Response]
    G --> H[Local Data Restoration if Enabled]
    H --> I[Information Integrity Validation]
    I --> J{Validation Passed?}
    J -->|Yes| K[Enable Email Copy]
    J -->|No| L[Display Warning and Disable Copy]
    H --> M[Dashboard and Change Tracker]
```

## Technology Stack

| Component | Technology |
|-----------|------------|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| AI Provider | Groq API |
| Default LLM | OpenAI GPT-OSS 120B |
| Data Validation | JavaScript and Regular Expressions |
| Privacy Layer | Client-side Data Masking |
| Change Tracking | Word-level Diff Algorithm |
| Environment Management | dotenv |

## Example Use Case

### Original Email

> I am really disappointed with your work. You have already delayed the project multiple times. We agreed on a payment of ₹50,000. Finish the project by 30 December 2026.

### Example Rewritten Email

> Dear Rahul,
>
> I would like to follow up regarding the ongoing project and its delivery timeline.
>
> As agreed, the total project payment is ₹50,000. Could you please ensure that the project is completed by 30 December 2026?
>
> I would appreciate your confirmation regarding the timeline.

### Sample Dashboard Results

The following values were observed during a separate demonstration involving a delayed project and payment discussion.

| Metric | Original | Rewritten |
|--------|----------|-----------|
| Professionalism | 30% | 85% |
| Politeness | 20% | 90% |
| Clarity | 60% | 95% |
| Communication Risk | 80% | 10% |
| Information Integrity | — | 100% |

Communication scores are AI-generated estimates. Information integrity is calculated through rule-based validation of detected values.

## Installation and Setup

### Prerequisites

- Node.js 18 or later
- npm
- Git
- Groq API Key

### 1. Clone the repository

```bash
git clone https://github.com/PhantomPrince-tech/SmartMail-AI.git
cd SmartMail-AI
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root directory.

```env
PORT=3000
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-120b
```

Generate your API key from the [Groq Console](https://console.groq.com/keys).

### 4. Start the application

```bash
npm start
```

### 5. Open in your browser

```text
http://localhost:3000
```

## Project Structure

```text
SmartMail-AI/
├── public/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── privacy.js
│   ├── validator.js
│   └── diff.js
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Checks server and API configuration |
| POST | `/api/rewrite` | Processes email rewriting requests |

## Privacy and Limitations

- API credentials are managed through server-side environment variables.
- Sensitive information can be masked locally before AI processing.
- Rule-based validation helps detect changes to supported data types.
- Local masking may miss sensitive information in unstructured text.
- The Hallucination Firewall cannot guarantee complete factual accuracy.
- Recipient reactions and communication scores are AI-generated estimates.
- Users should review rewritten emails before sending them.

## Future Improvements

- [ ] Gmail and Outlook integration
- [ ] Browser extension
- [ ] Multilingual email rewriting
- [ ] Advanced semantic consistency validation
- [ ] Custom writing preferences
- [ ] Automated testing and evaluation
- [ ] Deployment and production hardening

## Learning Outcomes

Through this project, I gained practical experience in:

- Large Language Model integration
- Prompt engineering
- REST API development
- Client-server communication
- Privacy-aware application design
- AI output validation
- Text comparison algorithms
- Full-stack JavaScript development

## Author

**Prince Pandey**

GitHub: [@PhantomPrince-tech](https://github.com/PhantomPrince-tech)

## Feedback

Suggestions, feedback and contributions are welcome.

If you find this project interesting, consider giving the repository a star.
