/**
 * A practice "AI assistant" for prompt-writing labs. It is NOT a language
 * model: it reads the learner's prompt, spots the ingredients of a good
 * prompt (role, task, context, tone, length, format) and answers from
 * templates that visibly get better as the prompt does. That makes the
 * lesson of each step obvious and costs nothing to run.
 *
 * It understands three practice tasks (a leave email, advice from an
 * expert, a study plan), follow-ups ("make it shorter"), and questions that
 * need live information (which it declines, as real assistants should).
 */

export type PromptFeatures = {
  role: boolean;
  task: boolean;
  context: boolean;
  tone: boolean;
  length: boolean;
  format: boolean;
};

export type PromptEvent = {
  kind: "prompt";
  scenario: "leave" | "advice" | "plan" | "followup" | "realtime" | "other";
  features: PromptFeatures;
  words: number;
  hasDate: boolean;
  hasReason: boolean;
};

export type ChatMessage = { from: "you" | "ai"; text: string; coach?: string };

const MONTHS =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DAYS = "monday|tuesday|wednesday|thursday|friday|saturday|sunday";
const DATE_RE = new RegExp(
  `\\b((?:next|this|coming)\\s+(?:${DAYS}|week|month)|tomorrow|day after tomorrow|(?:\\d{1,2}(?:st|nd|rd|th)?\\s*(?:to|-|–|and)\\s*)?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTHS})\\b|(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?(?:\\s*(?:to|-|–)\\s*\\d{1,2}(?:st|nd|rd|th)?)?|\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?|(?:${DAYS}))\\b`,
  "i",
);
const REASON_RE =
  /\b(?:because(?: of)?|due to|as i(?:'m| am| have| need)?|since|for my|to attend|for a|for the)\s+([^.,;!?\n]{3,60})/i;
const ROLE_RE =
  /\b(?:you are|you're|act as|pretend (?:to be|you are)|imagine you(?:'re| are)|as an? (?:expert|experienced|senior|professional))\s+(?:an?\s+)?([^.,;!?\n]{3,60})/i;
const TONE_RE =
  /\b(polite|politely|formal|formally|friendly|casual|warm|respectful|confident|simple|humble|encouraging|cheerful|funny|serious)\b/i;
const LENGTH_RE =
  /\b(\d+\s*(?:words?|lines?|sentences?|bullets?|points?|paragraphs?|days?)|short|shorter|brief|briefly|concise|one paragraph|under \d+|less than \d+|max(?:imum)? \d+|in a few lines)\b/i;
const FORMAT_RE =
  /\b(table|bullets?|bullet points|list|numbered|checklist|steps|step[- ]by[- ]step|columns|headings|json)\b/i;
const FOLLOWUP_RE =
  /\b(shorter|simpler|simple words|more detail|longer|add|remove|change|instead|again|rewrite|another|more formal|more friendly|make it|can you|now)\b/i;
const REALTIME_RE =
  /\b(today|tonight|right now|current|currently|latest|live|this week's|weather|news|score|stock price|share price|exchange rate|who won|yesterday)\b/i;

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function clean(s: string) {
  return s
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
}

export function analyze(prompt: string): PromptFeatures & {
  date?: string;
  reason?: string;
  roleText?: string;
  toneWord?: string;
} {
  const text = prompt.trim();
  const date = text.match(DATE_RE)?.[1];
  const reason = text.match(REASON_RE)?.[1];
  const roleText = text.match(ROLE_RE)?.[1];
  const toneWord = text.match(TONE_RE)?.[1]?.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  return {
    role: !!roleText,
    task:
      words >= 2 &&
      /\b(write|draft|create|make|give|plan|list|explain|summari[sz]e|suggest|help|tell|what|how|why|compose|prepare|design|teach|advise|recommend)\b/i.test(
        text,
      ),
    context:
      !!date ||
      !!reason ||
      (/\b(i am|i'm|my|our|we)\b/i.test(text) && words >= 10),
    tone: !!toneWord,
    length: LENGTH_RE.test(text),
    format: FORMAT_RE.test(text),
    date: date ? clean(date) : undefined,
    reason: reason ? clean(reason) : undefined,
    roleText: roleText ? clean(roleText) : undefined,
    toneWord,
  };
}

const COACH_LABELS: [keyof PromptFeatures, string][] = [
  ["role", "a role"],
  ["context", "context"],
  ["tone", "a tone"],
  ["length", "a length"],
  ["format", "a format"],
];

function coachNote(f: PromptFeatures): string {
  const have = COACH_LABELS.filter(([k]) => f[k]).map(([, l]) => l);
  const missing = COACH_LABELS.filter(([k]) => !f[k]).map(([, l]) => l);
  if (!missing.length)
    return "Prompt coach: this prompt has every ingredient. Great prompt!";
  return `Prompt coach: ${have.length ? `you gave ${have.join(", ")}. ` : ""}Try adding ${missing.slice(0, 2).join(" or ")} to get a sharper answer.`;
}

export class PromptSim {
  messages: ChatMessage[] = [];
  private lastScenario: PromptEvent["scenario"] | null = null;
  private lastAnswer = "";
  private lastPlanDays = 3;
  private lastPlanFormat: "table" | "bullets" = "table";

  send(prompt: string): { reply: ChatMessage; event: PromptEvent } {
    const text = prompt.trim();
    const a = analyze(text);
    const words = text.split(/\s+/).filter(Boolean).length;
    const lower = text.toLowerCase();

    let scenario: PromptEvent["scenario"] = "other";
    if (REALTIME_RE.test(lower) && /\?|what|who|how|tell|is it/.test(lower))
      scenario = "realtime";
    else if (
      this.lastScenario &&
      this.lastScenario !== "realtime" &&
      words <= 15 &&
      FOLLOWUP_RE.test(lower) &&
      !/\b(email|leave|plan|schedule|timetable|you are|act as|advice|tips)\b/.test(
        lower,
      )
    )
      scenario = "followup";
    else if (
      /\b(leave|day off|days off|holiday|vacation|time off|absence)\b/.test(
        lower,
      ) &&
      /\b(email|mail|message|letter|application|request|note)\b/.test(lower)
    )
      scenario = "leave";
    else if (/\b(plan|schedule|timetable|routine|roadmap)\b/.test(lower))
      scenario = "plan";
    else if (
      a.role ||
      /\b(advice|tips|suggest|recommend|how (do|should|can) i|guide me)\b/.test(
        lower,
      )
    )
      scenario = "advice";

    let answer: string;
    switch (scenario) {
      case "leave":
        answer = this.leaveEmail(a, words);
        break;
      case "plan":
        answer = this.studyPlan(text, a);
        break;
      case "advice":
        answer = this.advice(text, a);
        break;
      case "followup":
        answer = this.followUp(lower);
        break;
      case "realtime":
        answer =
          "I can't check that. I don't have live internet access, and what I know stops at my training date, so I could easily give you an outdated or made-up answer.\n\nFor anything current (weather, news, prices, scores) check a trusted source directly, or use an AI tool that shows you the web pages it searched.";
        break;
      default:
        answer =
          words < 3
            ? "Could you tell me a bit more about what you need? For example: what should I write or explain, who it's for, and how long it should be."
            : "Here's a general answer. To make it genuinely useful, tell me who it's for, what it's for, and the format you want (a short email, a table, 5 bullet points...).";
    }

    if (scenario !== "followup") this.lastScenario = scenario;
    this.lastAnswer = answer;
    const reply: ChatMessage = {
      from: "ai",
      text: answer,
      coach:
        scenario === "realtime" || scenario === "followup"
          ? undefined
          : coachNote(a),
    };
    this.messages.push({ from: "you", text }, reply);
    return {
      reply,
      event: {
        kind: "prompt",
        scenario,
        features: a,
        words,
        hasDate: !!a.date,
        hasReason: !!a.reason,
      },
    };
  }

  private leaveEmail(a: ReturnType<typeof analyze>, words: number): string {
    const vague = words <= 8 && !a.date && !a.reason;
    const when = a.date
      ? /^\d|^(next|this|coming|tomorrow|day)/i.test(a.date)
        ? `on ${a.date}`
        : `on ${a.date}`
      : "from [start date] to [end date]";
    const why = a.reason ? a.reason.replace(/^my /i, "my ") : "[reason]";
    if (vague) {
      return `Subject: Leave Request\n\nDear [Manager's Name],\n\nI would like to request leave ${when} for ${why}. I will make sure my work is covered while I am away.\n\nPlease let me know if this is acceptable.\n\nBest regards,\n[Your Name]`;
    }
    const tone = a.toneWord ?? "";
    const short = a.length;
    const greeting = /friendly|casual|warm|cheerful/.test(tone)
      ? "Hi [Manager's Name],"
      : /formal|respectful/.test(tone)
        ? "Dear Sir/Madam,"
        : "Dear [Manager's Name],";
    const opener = /friendly|casual|warm|cheerful/.test(tone)
      ? "Hope you're doing well!"
      : /formal|respectful/.test(tone)
        ? "I am writing to respectfully request leave."
        : "I hope you are well.";
    const ask = `I'd like to take leave ${when}${a.reason ? ` ${/^(to|for)\b/i.test(why) ? why : `because of ${why}`}` : ""}.`;
    const cover =
      "I'll finish my pending tasks before I go and share a handover note so nothing is blocked while I'm away.";
    const close = /friendly|casual|warm|cheerful/.test(tone)
      ? "Thanks so much!"
      : "Thank you for considering my request.";
    const sign = /friendly|casual|warm|cheerful/.test(tone)
      ? "Cheers,\n[Your Name]"
      : "Kind regards,\n[Your Name]";
    const subject = `Subject: Leave request${a.date ? ` · ${cap(a.date)}` : ""}`;
    return short
      ? `${subject}\n\n${greeting}\n\n${ask} ${cover}\n\n${close}\n${sign}`
      : `${subject}\n\n${greeting}\n\n${opener} ${ask}\n\n${cover} I'll also be reachable on my phone for anything urgent.\n\n${close}\n\n${sign}`;
  }

  private advice(text: string, a: ReturnType<typeof analyze>): string {
    const role = a.roleText ? a.roleText.replace(/^(a|an)\s+/i, "") : null;
    const aboutAI =
      /\b(ai|artificial intelligence|chatgpt|gemini|copilot|claude|machine learning|prompt)/i.test(
        text,
      );
    const points = aboutAI
      ? [
          "**Start with one tool.** Pick ChatGPT, Gemini, Claude or Copilot and use it every day for a week on real tasks: emails, summaries, ideas.",
          "**Learn to prompt.** Give it a role, context, a tone and the format you want. Better prompts matter more than which tool you pick.",
          "**Always check the output.** AI can sound confident and still be wrong. Verify facts, numbers and names before you use them.",
          "**Build a small project.** Automate one boring task at work or study. A real result teaches more than ten videos.",
        ]
      : [
          "**Get clear on the goal.** Write down exactly what you want to achieve and by when.",
          "**Break it into small steps.** Do one small step every day rather than one big push.",
          "**Ask for feedback early.** Share your work with someone experienced before it's finished.",
        ];
    const intro = role
      ? `As ${/^[aeiou]/i.test(role) ? "an" : "a"} ${role}, here's what I'd tell you:`
      : "Here are some general tips:";
    const outro = role
      ? "\n\nIf you tell me your background and how many hours a week you have, I can turn this into a plan."
      : '\n\n(Tip: giving me a role, like "You are a career coach", gets you more expert, focused advice.)';
    return `${intro}\n\n${points.map((p, i) => `${i + 1}. ${p}`).join("\n")}${outro}`;
  }

  private studyPlan(text: string, a: ReturnType<typeof analyze>): string {
    const daysMatch = text.match(
      /\b(\d+|one|two|three|four|five|six|seven)[\s-]*days?\b/i,
    );
    const wordNums: Record<string, number> = {
      one: 1,
      two: 2,
      three: 3,
      four: 4,
      five: 5,
      six: 6,
      seven: 7,
    };
    const days = Math.min(
      7,
      Math.max(
        1,
        daysMatch
          ? Number(daysMatch[1]) || wordNums[daysMatch[1].toLowerCase()] || 3
          : 3,
      ),
    );
    const minutes = text.match(/\b(\d+)\s*(minutes?|mins?|hours?|hrs?)\b/i);
    const time = minutes
      ? `${minutes[1]} ${minutes[2].startsWith("h") ? "hour" : "min"}${minutes[1] === "1" ? "" : "s"}`
      : "30 mins";
    const topicMatch = text.match(
      /\b(?:learn(?:ing)?|stud(?:y|ying)|master(?:ing)?|about|on)\s+([a-z][\w+#. -]{1,30}?)(?=\s+(?:in|for|with|as|over|within)\b|\s*[,.;!?]|\s*$)/i,
    );
    const topic = topicMatch ? topicMatch[1].trim() : "AI basics";
    const aiTopic =
      /\b(ai|artificial intelligence|chatgpt|gemini|copilot|claude|prompt|machine learning|genai)\b/i.test(
        topic,
      );
    const topics = (
      aiTopic
        ? [
            [
              "What AI is",
              "Watch the intro lessons; list 5 places you already use AI",
            ],
            [
              "Your first prompts",
              "Ask an AI tool to explain a topic you know, then check its answer",
            ],
            [
              "Prompt ingredients",
              "Rewrite one prompt with a role, context, tone and format",
            ],
            [
              "AI for work",
              "Draft an email and summarise a long document with AI",
            ],
            [
              "AI for images",
              "Create 3 images from text and compare the results",
            ],
            [
              "Limits and safety",
              "Find one mistake an AI makes; learn what not to share",
            ],
            [
              "Mini project",
              "Use AI to plan, write and check a real task end to end",
            ],
          ]
        : [
            [
              `${cap(topic)} basics`,
              "Watch an intro and write down the 5 key terms",
            ],
            [
              "Core concepts",
              "Work through the fundamentals with small examples",
            ],
            [
              "Hands-on practice",
              "Do 3 short exercises without looking at the answers",
            ],
            [
              "Common mistakes",
              "Review what beginners get wrong and fix one of yours",
            ],
            ["Mini project", `Build something small with ${topic}`],
            ["Review", "Revise your notes and explain the topic to a friend"],
            ["Go further", "Pick one advanced topic to explore next"],
          ]
    ).slice(0, days);
    this.lastPlanDays = days;
    this.lastPlanFormat = /\btable|columns\b/i.test(text) ? "table" : "bullets";
    if (!a.format) {
      return `Sure! Over the next ${days} days you could start by learning what AI is and trying a few prompts, then move on to using it for work tasks like emails and summaries, look at image tools, learn about its limits, and finish with a small project. Spend about ${time} a day.\n\n(This is a wall of text. Ask for a table or bullet points and it becomes much easier to follow.)`;
    }
    if (this.lastPlanFormat === "table") {
      return `Here's your ${days}-day plan:\n\n| Day | Topic | Practice task | Time |\n|---|---|---|---|\n${topics.map(([t, p], i) => `| ${i + 1} | ${t} | ${p} | ${time} |`).join("\n")}`;
    }
    return `Here's your ${days}-day plan:\n\n${topics.map(([t, p], i) => `- **Day ${i + 1}: ${t}.** ${p} (${time})`).join("\n")}`;
  }

  private followUp(lower: string): string {
    const last = this.lastAnswer;
    if (/shorter|brief|concise|less/.test(lower)) {
      if (this.lastScenario === "plan") {
        const days = Math.max(1, Math.min(this.lastPlanDays, 3));
        const sim = new PromptSim();
        return `Sure, here's a shorter version:\n\n${sim
          .studyPlan(`${days} days ${this.lastPlanFormat}`, {
            ...analyze(this.lastPlanFormat),
            format: true,
          })
          .replace(/^Here's your .*\n\n/, "")}`;
      }
      const paras = last.split("\n\n");
      return `Sure, here's a shorter version:\n\n${paras.filter((p, i) => i === 0 || i === 1 || i >= paras.length - 1).join("\n\n")}`;
    }
    if (/simple|simpler|easy|easier/.test(lower)) {
      return `Here it is in simpler words:\n\n${last.replace(/\*\*/g, "").split("\n").slice(0, 6).join("\n")}`;
    }
    if (/formal/.test(lower))
      return `Here's a more formal version:\n\n${last.replace(/^Hi /m, "Dear ").replace("Thanks so much!", "Thank you for your consideration.").replace("Cheers,", "Yours sincerely,")}`;
    if (/friendly|casual/.test(lower))
      return `Here's a friendlier version:\n\n${last.replace(/^Dear (Sir\/Madam|\[Manager's Name\]),/m, "Hi [Manager's Name],").replace("Kind regards,", "Cheers,")}`;
    if (/add|more|another|longer|detail/.test(lower)) {
      return `Done, I added more detail:\n\n${last}\n\n**Extra tip:** keep notes of the prompts that worked well, so you can reuse them.`;
    }
    return `Sure, here's an updated version:\n\n${last}`;
  }
}
