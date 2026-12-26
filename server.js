require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'openai/gpt-oss-120b';

const ALLOWED_TONES = new Set(['Formal', 'Casual', 'Professional']);
const ALLOWED_RECIPIENTS = new Set([
  'Manager',
  'Professor',
  'Teacher',
  'HR',
  'Client',
  'Colleague',
  'Friend'
]);

function clampScore(value, fallback = 50) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeScores(raw, fallback) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    professionalism: clampScore(src.professionalism, fallback.professionalism),
    politeness: clampScore(src.politeness, fallback.politeness),
    clarity: clampScore(src.clarity, fallback.clarity),
    communicationRisk: clampScore(src.communicationRisk, fallback.communicationRisk)
  };
}

function sanitizeStringArray(arr, limit = 6) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item) => typeof item === 'string' && item.trim())
    .map((item) => item.trim())
    .slice(0, limit);
}

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function isApiKeyConfigured() {
  const key = (process.env.GROQ_API_KEY || '').trim();
  return Boolean(key && key !== 'your_groq_api_key_here');
}

function getModel() {
  return (process.env.GROQ_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    apiKeyConfigured: isApiKeyConfigured(),
    model: getModel()
  });
});

app.post('/api/rewrite', async (req, res) => {
  const { email, tone, recipient } = req.body || {};

  if (typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ error: 'Please enter an original email to rewrite.' });
  }

  if (email.length > 8000) {
    return res.status(400).json({ error: 'Email is too long (maximum 8,000 characters).' });
  }

  if (!ALLOWED_TONES.has(tone)) {
    return res.status(400).json({ error: 'Invalid tone. Choose Formal, Casual, or Professional.' });
  }

  if (!ALLOWED_RECIPIENTS.has(recipient)) {
    return res.status(400).json({
      error: 'Invalid recipient. Choose Manager, Professor, Teacher, HR, Client, Colleague, or Friend.'
    });
  }

  if (!isApiKeyConfigured()) {
    return res.status(503).json({
      error: 'GROQ_API_KEY is not configured. Add your Groq API key to the backend .env file and restart the server.',
      code: 'MISSING_API_KEY'
    });
  }

  const systemPrompt = [
    'You are SmartMail AI 2.0, an intelligent email security and communication assistant.',
    'Perform ALL analysis, scoring, recipient simulation, and rewriting in a single response and return ONLY valid JSON.',
    'Required JSON schema:',
    '{',
    '  "detectedTone": "string (1-3 words describing the original email tone, e.g. Frustrated, Aggressive, Casual, Polite, Neutral, Urgent, Formal)",',
    '  "riskWarnings": ["array of strings identifying any rude, aggressive, passive-aggressive, demanding, unprofessional, or inappropriate phrases/risks in the original email; empty array [] if none"],',
    '  "subject": "concise, appropriate email subject line tailored to the target tone and recipient",',
    '  "rewrittenEmail": "the complete rewritten email body matching the requested tone and recipient",',
    '  "originalScores": {',
    '    "professionalism": 0-100 integer,',
    '    "politeness": 0-100 integer,',
    '    "clarity": 0-100 integer,',
    '    "communicationRisk": 0-100 integer (higher means higher risk of misinterpretation or offense)',
    '  },',
    '  "rewrittenScores": {',
    '    "professionalism": 0-100 integer,',
    '    "politeness": 0-100 integer,',
    '    "clarity": 0-100 integer,',
    '    "communicationRisk": 0-100 integer',
    '  },',
    '  "reactionSimulator": {',
    '    "estimatedReaction": "1-2 sentences estimating how the target recipient is likely to perceive the rewritten email",',
    '    "communicationRisk": "Low" | "Medium" | "High",',
    '    "suggestions": ["2-3 concise actionable suggestions for the sender"]',
    '  },',
    '  "changeExplanations": ["2-4 concise bullet explanations describing key tone, politeness, clarity, or risk-mitigation changes made"]',
    '}',
    'Strict preservation & privacy rules:',
    '- Preserve EVERY date, number, monetary amount, percentage, time, reference ID, phone number, and email address from the original email verbatim without altering, rounding, or omitting any of them.',
    '- If the original email contains bracketed privacy placeholders such as [EMAIL_1], [PHONE_1], [AMOUNT_1], [DATE_1], or [REF_1], keep EVERY placeholder token EXACTLY verbatim (same spelling, brackets, and number) in the rewritten email, and do not invent new placeholder tokens.',
    '- Remove or soften rude/aggressive/inappropriate language while keeping the core message intact.',
    '- Do not include markdown code fences or extra text outside the JSON object.'
  ].join('\n');

  const userPrompt = [
    `Target Tone: ${tone}`,
    `Recipient: ${recipient}`,
    '',
    'Original Email:',
    email.trim()
  ].join('\n');

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY.trim()}`
      },
      body: JSON.stringify({
        model: getModel(),
        temperature: 0.3,
        max_tokens: 2200,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const apiMsg = data?.error?.message || `Groq API request failed with status ${response.status}.`;
      return res.status(response.status === 401 ? 401 : 502).json({
        error: apiMsg,
        code: response.status === 401 ? 'INVALID_API_KEY' : 'GROQ_API_ERROR'
      });
    }

    const rawContent = data?.choices?.[0]?.message?.content;
    if (!rawContent) {
      return res.status(502).json({ error: 'Empty response received from Groq API.' });
    }

    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      const match = rawContent.match(/\{[\s\S]*\}/);
      if (!match) {
        return res.status(502).json({ error: 'Failed to parse structured JSON from Groq API.' });
      }
      parsed = JSON.parse(match[0]);
    }

    const rawSim = parsed.reactionSimulator && typeof parsed.reactionSimulator === 'object'
      ? parsed.reactionSimulator
      : {};
    const riskLevel = ['Low', 'Medium', 'High'].includes(rawSim.communicationRisk)
      ? rawSim.communicationRisk
      : 'Low';

    const result = {
      detectedTone: typeof parsed.detectedTone === 'string' && parsed.detectedTone.trim()
        ? parsed.detectedTone.trim()
        : 'Neutral',
      riskWarnings: sanitizeStringArray(parsed.riskWarnings, 8),
      subject: typeof parsed.subject === 'string' ? parsed.subject.trim() : '',
      rewrittenEmail: typeof parsed.rewrittenEmail === 'string' ? parsed.rewrittenEmail.trim() : '',
      originalScores: normalizeScores(parsed.originalScores, {
        professionalism: 50,
        politeness: 50,
        clarity: 50,
        communicationRisk: 50
      }),
      rewrittenScores: normalizeScores(parsed.rewrittenScores, {
        professionalism: 85,
        politeness: 85,
        clarity: 85,
        communicationRisk: 15
      }),
      reactionSimulator: {
        recipient,
        estimatedReaction: typeof rawSim.estimatedReaction === 'string' && rawSim.estimatedReaction.trim()
          ? rawSim.estimatedReaction.trim()
          : `Likely to be received constructively by a ${recipient.toLowerCase()}.`,
        communicationRisk: riskLevel,
        suggestions: sanitizeStringArray(rawSim.suggestions, 4)
      },
      changeExplanations: sanitizeStringArray(parsed.changeExplanations, 5),
      model: data.model || getModel()
    };

    if (!result.rewrittenEmail) {
      return res.status(502).json({ error: 'Model returned an empty rewritten email.' });
    }

    return res.json(result);
  } catch (err) {
    console.error('Groq API error:', err);
    return res.status(500).json({ error: 'Server error while contacting Groq API.' });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`SmartMail AI server running at http://localhost:${PORT}`);
    console.log(`Configured model: ${getModel()}`);
    if (!isApiKeyConfigured()) {
      console.warn('WARNING: GROQ_API_KEY is not configured in .env');
    }
  });
}

module.exports = app;
