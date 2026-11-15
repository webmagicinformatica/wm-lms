"use client";

import { useState } from "react";

import { QuizQuestionType } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { PlusIcon, TrashIcon } from "@/components/ui/icons";

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2";
const iconBtn =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400";

/**
 * Builds the `data` JSON blob the backend expects per question type (see
 * app/services/quiz.py validate_question_data) and submits it alongside
 * `type`/`prompt` as a Server Action form. One form, four shapes -- the type
 * selector swaps which fields render, all client-side state until submit.
 */
export function QuizQuestionForm({
  action,
  nextOrder,
  returnTo,
}: {
  action: (formData: FormData) => void;
  nextOrder: number;
  /** Course-editor URL to come back to after adding (see ReturnToInput). */
  returnTo?: string;
}) {
  const [type, setType] = useState<QuizQuestionType>("MCQ");
  const [options, setOptions] = useState(["", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [correctBool, setCorrectBool] = useState(true);
  const [pairs, setPairs] = useState([
    { left: "", right: "" },
    { left: "", right: "" },
  ]);

  function handleSubmit(formData: FormData) {
    let data: object;
    if (type === "MCQ" || type === "FILL_BLANK") {
      data = { options: options.map((o) => o.trim()).filter(Boolean), correct_index: correctIndex };
    } else if (type === "TRUE_FALSE") {
      data = { correct: correctBool };
    } else {
      data = { pairs: pairs.filter((p) => p.left.trim() && p.right.trim()) };
    }
    formData.set("type", type);
    formData.set("data", JSON.stringify(data));
    formData.set("order", String(nextOrder));
    if (returnTo) formData.set("return_to", returnTo);
    action(formData);
  }

  const explanationField = (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-xs text-muted">Explanation (optional -- shown on the scorecard after submit)</span>
      <textarea
        name="explanation"
        rows={2}
        className={fieldClass}
        placeholder="Why this is the correct answer"
      />
    </label>
  );

  return (
    <form action={handleSubmit} className="flex flex-col gap-3 rounded-md border border-dashed border-border p-3">
      <label className="flex flex-col gap-1 text-sm">
        Question type
        <select
          value={type}
          onChange={(e) => setType(e.target.value as QuizQuestionType)}
          className={fieldClass}
        >
          <option value="MCQ">Multiple choice</option>
          <option value="TRUE_FALSE">True / False</option>
          <option value="FILL_BLANK">Fill in the blank (from options)</option>
          <option value="MATCH">Match the pairs</option>
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        {type === "FILL_BLANK" ? "Sentence (use ___ for the blank)" : "Question"}
        <textarea
          name="prompt"
          required
          rows={2}
          className={fieldClass}
          placeholder={
            type === "FILL_BLANK" ? "The ___ command lists files in Linux." : "Which is an AWS compute service?"
          }
        />
      </label>

      {(type === "MCQ" || type === "FILL_BLANK") && (
        <div className="flex flex-col gap-2">
          <span className="text-xs text-muted">Options -- pick the correct one</span>
          {options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name="correct_option"
                checked={correctIndex === i}
                onChange={() => setCorrectIndex(i)}
                aria-label={`Option ${i + 1} is correct`}
              />
              <input
                value={opt}
                onChange={(e) => setOptions(options.map((o, idx) => (idx === i ? e.target.value : o)))}
                placeholder={`Option ${i + 1}`}
                className={`flex-1 ${fieldClass}`}
              />
              {options.length > 2 && (
                <button
                  type="button"
                  className={iconBtn}
                  aria-label="Remove option"
                  onClick={() => {
                    setOptions(options.filter((_, idx) => idx !== i));
                    if (correctIndex >= i && correctIndex > 0) setCorrectIndex(correctIndex - 1);
                  }}
                >
                  <TrashIcon />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => setOptions([...options, ""])}
            className="flex w-fit items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <PlusIcon className="h-3 w-3" /> Add option
          </button>
        </div>
      )}

      {type === "TRUE_FALSE" && (
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" checked={correctBool} onChange={() => setCorrectBool(true)} /> True
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" checked={!correctBool} onChange={() => setCorrectBool(false)} /> False
          </label>
        </div>
      )}

      {type === "MATCH" && (
        <div className="flex flex-col gap-2">
          <span className="text-xs text-muted">Pairs -- each left matches its right</span>
          {pairs.map((pair, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={pair.left}
                onChange={(e) =>
                  setPairs(pairs.map((p, idx) => (idx === i ? { ...p, left: e.target.value } : p)))
                }
                placeholder="Left"
                className={`flex-1 ${fieldClass}`}
              />
              <span className="text-muted">&rarr;</span>
              <input
                value={pair.right}
                onChange={(e) =>
                  setPairs(pairs.map((p, idx) => (idx === i ? { ...p, right: e.target.value } : p)))
                }
                placeholder="Right"
                className={`flex-1 ${fieldClass}`}
              />
              {pairs.length > 2 && (
                <button
                  type="button"
                  className={iconBtn}
                  aria-label="Remove pair"
                  onClick={() => setPairs(pairs.filter((_, idx) => idx !== i))}
                >
                  <TrashIcon />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => setPairs([...pairs, { left: "", right: "" }])}
            className="flex w-fit items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <PlusIcon className="h-3 w-3" /> Add pair
          </button>
        </div>
      )}

      {explanationField}

      <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        Add question
      </SubmitButton>
    </form>
  );
}
