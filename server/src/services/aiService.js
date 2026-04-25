import OpenAIClient from "openai";

const fallbackTopics = [
  {
    topic: "Core Concepts",
    subtopics: ["Definitions", "Foundational principles", "Common examples"],
    keyConcepts: ["Recall", "application", "comparison"],
    confidence: 0.68
  },
  {
    topic: "Problem Solving",
    subtopics: ["Worked examples", "Exam patterns", "Frequent mistakes"],
    keyConcepts: ["method selection", "stepwise reasoning", "accuracy"],
    confidence: 0.64
  },
  {
    topic: "Revision Priorities",
    subtopics: ["High-yield points", "Formulae or rules", "Short answer framing"],
    keyConcepts: ["active recall", "spacing", "self-testing"],
    confidence: 0.62
  }
];

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";
const DEFAULT_GROQ_VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";
const allowedDifficulties = new Set(["Easy", "Medium", "Hard"]);

function getGroqClient() {
  if (!process.env.GROQ_API_KEY) return null;
  return new OpenAIClient({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: GROQ_BASE_URL
  });
}

function getGroqModel({ vision = false } = {}) {
  if (vision) {
    return process.env.GROQ_VISION_MODEL || DEFAULT_GROQ_VISION_MODEL;
  }

  return process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
}

function tryParseJson(content, fallback) {
  try {
    const cleaned = content.replace(/^```(?:json)?/i, "").replace(/```$/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    return fallback;
  }
}

function normalizeQuestionType(value) {
  const type = String(value || "mcq").toLowerCase().replace(/[^a-z]/g, "");

  if (["short", "shortanswer", "written", "descriptive"].includes(type)) {
    return "short";
  }

  return "mcq";
}

function normalizeDifficulty(value, fallback = "Medium") {
  const difficulty = String(value || fallback).trim();
  const normalized = difficulty.charAt(0).toUpperCase() + difficulty.slice(1).toLowerCase();

  return allowedDifficulties.has(normalized) ? normalized : fallback;
}

function normalizeCorrectAnswer({ correctAnswer, options }) {
  const value = String(correctAnswer || "").trim();
  const letter = value.length === 1 ? value.toUpperCase().charCodeAt(0) - 65 : -1;

  if (letter >= 0 && letter < options.length) {
    return options[letter];
  }

  const matchingOption = options.find((option) => option.toLowerCase() === value.toLowerCase());
  return matchingOption || value;
}

function normalizeQuestions({ questions, subject, topics, difficulty, count }) {
  const normalized = questions
    .map((question, index) => {
      const type = normalizeQuestionType(question.type || question.questionType);
      const prompt = String(
        question.prompt || question.question || question.text || question.title || ""
      ).trim();
      const topic = String(question.topic || topics[index % topics.length] || "General Revision").trim();
      const options = Array.isArray(question.options)
        ? question.options.map((option) => String(option).trim()).filter(Boolean)
        : [];
      const correctAnswer = String(
        question.correctAnswer ||
          question.correct_answer ||
          question.answer ||
          question.correct ||
          question.solution ||
          ""
      ).trim();

      if (!prompt || !correctAnswer) return null;
      const normalizedCorrectAnswer =
        type === "mcq" ? normalizeCorrectAnswer({ correctAnswer, options }) : correctAnswer;

      return {
        prompt,
        type,
        options: type === "mcq" ? options : [],
        correctAnswer: normalizedCorrectAnswer,
        topic,
        difficulty: normalizeDifficulty(question.difficulty, difficulty)
      };
    })
    .filter(Boolean)
    .slice(0, count);

  if (normalized.length < count) {
    const fallbackQuestions = makeFallbackQuestions({
      subject,
      topics,
      difficulty,
      count,
      seed: Date.now()
    }).filter(
      (fallbackQuestion) =>
        !normalized.some((question) => question.prompt.toLowerCase() === fallbackQuestion.prompt.toLowerCase())
    );

    normalized.push(...fallbackQuestions.slice(0, count - normalized.length));
  }

  return normalized.length
    ? normalized.slice(0, count)
    : makeFallbackQuestions({ subject, topics, difficulty, count });
}

export async function extractTopicsFromNote({ filename, mimeType, text = "", imageDataUrl = "" }) {
  const client = getGroqClient();

  if (!client) {
    return {
      summary: `Development analysis for ${filename}. Configure GROQ_API_KEY to extract topics from real note content.`,
      topics: fallbackTopics
    };
  }

  const prompt = [
    "You are analyzing uploaded student notes for an adaptive revision app.",
    "Return strict JSON with keys summary and topics.",
    "Each topic needs topic, subtopics, keyConcepts, confidence.",
    `Filename: ${filename}`,
    `Mime type: ${mimeType}`,
    text
      ? `Extracted note text:\n${text}`
      : "If text is unavailable, inspect the image if provided. Otherwise infer conservative academic sections from metadata only."
  ].join("\n");

  const content = imageDataUrl
    ? [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: imageDataUrl } }
      ]
    : prompt;

  const response = await client.chat.completions.create({
    model: getGroqModel({ vision: Boolean(imageDataUrl) }),
    messages: [{ role: "user", content }],
    temperature: 0.25,
    response_format: { type: "json_object" }
  });

  const parsed = tryParseJson(response.choices[0]?.message?.content || "", {
    summary: "Topics extracted.",
    topics: fallbackTopics
  });

  return {
    summary: parsed.summary || "Topics extracted.",
    topics: Array.isArray(parsed.topics) && parsed.topics.length ? parsed.topics : fallbackTopics
  };
}

export async function generateAdaptiveTest({
  subject,
  notes,
  mastery,
  preferences,
  testMode = "daily",
  requestedQuestionCount,
  recentQuestions = []
}) {
  const topics = [
    ...new Set(
      notes.flatMap((note) => note.extractedTopics.map((item) => item.topic)).filter(Boolean)
    )
  ];
  const availableTopics = topics.length ? topics : fallbackTopics.map((item) => item.topic);
  const questionCount = Math.max(
    1,
    Math.min(
      30,
      Number(requestedQuestionCount) ||
        (testMode === "instant"
          ? 4
          : Math.max(4, Math.min(12, Math.round((preferences.dailyStudyMinutes || 45) / 8))))
    )
  );
  const weakTopics = mastery
    .filter((item) => item.masteryScore < 60)
    .sort((a, b) => a.masteryScore - b.masteryScore)
    .map((item) => item.topic);
  const variationSeed = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const client = getGroqClient();

  if (!client) {
    return makeFallbackQuestions({
      subject,
      topics: weakTopics.length ? [...weakTopics, ...availableTopics] : availableTopics,
      difficulty: preferences.difficulty,
      count: questionCount,
      seed: testMode === "instant" ? Date.now() : 0
    });
  }

  const prompt = [
    "Generate an adaptive student mock test as strict JSON.",
    "Return { questions: [{ prompt, type, options, correctAnswer, topic, difficulty }] }.",
    "Use only type values \"mcq\" or \"short\".",
    "Use only difficulty values \"Easy\", \"Medium\", or \"Hard\".",
    "For every question, correctAnswer is required.",
    "For MCQs, options must be an array of 4 strings and correctAnswer must exactly match one option.",
    "Use mostly MCQs plus one or two short-answer questions.",
    testMode === "instant"
      ? "This is an instant mini test, so keep it short, high-signal, and different from recent instant tests."
      : "This is the student's scheduled daily revision test.",
    testMode === "instant" ? `Variation seed: ${variationSeed}` : "",
    `Subject: ${subject.name}`,
    `Semester: ${subject.semester}`,
    `Preferred difficulty: ${preferences.difficulty}`,
    `Daily study minutes: ${preferences.dailyStudyMinutes}`,
    `Question count: ${questionCount}`,
    `Extracted topics: ${availableTopics.join(", ")}`,
    `Weak topics to emphasize: ${weakTopics.join(", ") || "none yet"}`,
    recentQuestions.length
      ? `Do not repeat or closely paraphrase these recent prompts:\n${recentQuestions
          .slice(0, 20)
          .map((question, index) => `${index + 1}. ${question}`)
          .join("\n")}`
      : ""
  ].join("\n");

  const response = await client.chat.completions.create({
    model: getGroqModel(),
    messages: [{ role: "user", content: prompt }],
    temperature: testMode === "instant" ? 0.75 : 0.35,
    response_format: { type: "json_object" }
  });

  const parsed = tryParseJson(response.choices[0]?.message?.content || "", { questions: [] });
  return Array.isArray(parsed.questions) && parsed.questions.length
    ? normalizeQuestions({
        questions: parsed.questions,
        subject,
        topics: availableTopics,
        difficulty: preferences.difficulty,
        count: questionCount
      })
    : makeFallbackQuestions({
        subject,
        topics: availableTopics,
        difficulty: preferences.difficulty,
        count: questionCount,
        seed: testMode === "instant" ? Date.now() : 0
      });
}

function makeFallbackQuestions({ subject, topics, difficulty, count, seed = 0 }) {
  const starters = [
    "Which revision action best strengthens understanding of",
    "Which exam strategy is most useful for",
    "What is the strongest way to check your clarity on",
    "Which practice method would reveal mistakes in"
  ];

  return Array.from({ length: count }, (_, index) => {
    const variant = (index + seed) % starters.length;
    const topic = topics[(index + seed) % topics.length];
    const isShort = index % 5 === 4;

    return {
      prompt: isShort
        ? `Explain one exam-ready idea from ${topic} in ${subject.name}.`
        : `${starters[variant]} ${topic}?`,
      type: isShort ? "short" : "mcq",
      options: isShort
        ? []
        : [
            "Reread notes passively",
            "Practice active recall with feedback",
            "Skip the topic until finals",
            "Memorize only headings"
          ],
      correctAnswer: isShort ? "A clear explanation with a definition, example, and application." : "Practice active recall with feedback",
      topic,
      difficulty: difficulty || "Medium"
    };
  });
}

export async function summarizePerformance({ subject, sessions, weakTopics }) {
  const client = getGroqClient();

  if (!client) {
    return `${subject.name} has ${sessions.length} saved test session${sessions.length === 1 ? "" : "s"}. Focus next on ${weakTopics.join(", ") || "newly uploaded topics"} and keep revision sessions short, active, and consistent.`;
  }

  const response = await client.chat.completions.create({
    model: getGroqModel(),
    messages: [
      {
        role: "user",
        content: `Summarize study performance in 3 concise sentences for ${subject.name}. Scores: ${sessions
          .map((session) => session.score)
          .join(", ")}. Weak topics: ${weakTopics.join(", ") || "none"}.`
      }
    ],
    temperature: 0.3
  });

  return response.choices[0]?.message?.content || "Keep revising steadily and prioritize weak topics.";
}
