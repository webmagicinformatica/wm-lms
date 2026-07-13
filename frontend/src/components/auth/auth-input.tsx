"use client";

import { useId, useState } from "react";

import { EyeIcon, EyeOffIcon } from "@/components/ui/icons";

type AuthInputProps = {
  name: string;
  type?: string;
  label: string;
  placeholder: string;
  icon: React.ReactNode;
  required?: boolean;
  minLength?: number;
};

export function AuthInput({ name, type = "text", label, placeholder, icon, required, minLength }: AuthInputProps) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3 text-muted">{icon}</span>
        <input
          id={id}
          name={name}
          type={isPassword && revealed ? "text" : type}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
          className="w-full rounded-md border border-border bg-background py-2 pl-10 pr-10 text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            className="absolute right-3 text-muted hover:text-foreground"
            aria-label={revealed ? "Hide password" : "Show password"}
          >
            {revealed ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
