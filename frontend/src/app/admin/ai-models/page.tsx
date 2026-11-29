import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { getSiteFeatures } from "@/lib/site-features";
import { AIModelsManager, type AIProviderRow, type Preset } from "@/components/admin/ai-models-manager";

export default async function AdminAIModelsPage() {
  await requireRole("ADMIN");
  const [providers, presets, features] = await Promise.all([
    apiFetch<AIProviderRow[]>("/api/admin/ai-providers"),
    apiFetch<Preset[]>("/api/admin/ai-providers/presets"),
    getSiteFeatures(),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div className="max-w-3xl">
        <h1 className="text-xl font-semibold">AI Models</h1>
        <p className="mt-1 text-sm text-muted">
          Connect AI providers: Anthropic (Claude), Azure OpenAI (billed to your Azure credits), or any OpenAI-compatible provider such as OpenAI, Google Gemini,
          Groq, OpenRouter, DeepSeek, Mistral or a self-hosted model. The <strong>active</strong> connection answers
          learners in the course assistant. Use <strong>Test</strong>{" "}to check a key and model before making it active.
          Each answer is billed by the provider, so set a spending limit in your provider&apos;s dashboard.
        </p>
        <p className="mt-2 text-sm">
          Course assistant is{" "}
          <strong className={features.ai_assistant_enabled ? "text-emerald-600 dark:text-emerald-400" : "text-muted"}>
            {features.ai_assistant_enabled ? "on" : "off"}
          </strong>{" "}
          for learners.{" "}
          <Link href="/admin/site-features" className="text-accent underline hover:text-accent-hover">
            Change in Site Features
          </Link>
        </p>
      </div>
      <div className="max-w-3xl">
        <AIModelsManager providers={providers} presets={presets} />
      </div>
    </main>
  );
}
