import type { PromptLabDef } from "@/lib/sim/types";

export const aiPromptBasics: PromptLabDef = {
  kind: "prompt",
  slug: "ai-prompt-basics",
  title: "Write prompts that get great answers",
  summary:
    "Practise the six ingredients of a good prompt (role, task, context, tone, length and format) with a practice AI assistant, and see each answer improve as your prompt does.",
  minutes: 15,
  level: "Beginner",
  doneTitle: "🎉 You can write prompts that work!",
  doneBody:
    "You turned a vague request into a precise one, gave the AI a role, asked for a format, refined with a follow-up and saw where AI's knowledge stops. Use the same recipe in ChatGPT, Gemini, Claude or Copilot.",
  steps: [
    {
      title: "Try a vague prompt",
      instructions:
        "Most people start like this. Ask the assistant to write a leave email to your manager in just a few words, and look at what you get back.",
      hint: "Write a leave email to my manager",
      check: (_sim, e) => e.scenario === "leave" && !e.hasDate && !e.hasReason,
      explain:
        "A vague prompt gets a generic answer full of [blanks] you still have to fill in yourself.",
    },
    {
      title: "Add context",
      instructions:
        "Ask again, but this time say **when** you need leave and **why**. Context is the biggest single improvement you can make.",
      hint: "Write a leave email to my manager for 12th December because of my sister's wedding",
      check: (_sim, e) => e.scenario === "leave" && e.hasDate && e.hasReason,
      explain:
        "With the date and reason, the email is ready to send, with no blanks to fill.",
    },
    {
      title: "Set the tone and length",
      instructions:
        "Same email, but tell the assistant **how it should sound** (polite, friendly, formal...) and **how long** it should be (short, under 80 words...).",
      hint: "Write a short, friendly leave email to my manager for 12th December because of my sister's wedding",
      check: (_sim, e) =>
        e.scenario === "leave" && e.features.tone && e.features.length,
      explain:
        "Tone and length turned a long, stiff letter into a short note that sounds like you.",
    },
    {
      title: "Give the AI a role",
      instructions:
        "New task: ask for advice on how to start learning AI, but first tell the assistant **who to be**, e.g. `You are a career coach`.",
      hint: "You are an experienced career coach. Give me advice on how to start learning AI as a working professional.",
      check: (_sim, e) =>
        e.features.role &&
        (e.scenario === "advice" ||
          e.scenario === "plan" ||
          e.scenario === "other"),
      explain:
        "A role focuses the AI's answer: it now answers like an expert, with practical, prioritised advice.",
    },
    {
      title: "Ask for a format",
      instructions:
        "Ask for a 5-day plan to learn AI basics, and say you want it **as a table** (or as bullet points).",
      hint: "Make a 5-day study plan to learn AI basics, 30 minutes a day, as a table",
      check: (_sim, e) => e.scenario === "plan" && e.features.format,
      explain:
        "Asking for a table turned a wall of text into a plan you can follow at a glance.",
    },
    {
      title: "Refine with a follow-up",
      instructions:
        "You don't have to start over. Reply to the last answer with a short follow-up, like `make it shorter` or `make it simpler`.",
      hint: "Make it shorter",
      check: (_sim, e) => e.scenario === "followup",
      explain:
        "AI chats remember the conversation, so a quick follow-up is the fastest way to adjust an answer.",
    },
    {
      title: "Spot the limits",
      instructions:
        "Ask the assistant about something happening **today**, like the weather in your city or the latest news. See how a responsible AI answers.",
      hint: "What is the weather in Pune today?",
      check: (_sim, e) => e.scenario === "realtime",
      explain:
        "AI models don't know live facts and can confidently make things up. Always verify facts, numbers and news.",
    },
  ],
};
