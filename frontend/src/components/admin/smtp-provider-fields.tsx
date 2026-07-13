"use client";

import { useRef } from "react";
import { SmtpEncryption, SmtpProvider, SmtpSettings } from "@/lib/types";

const PROVIDER_PRESETS: Record<SmtpProvider, { host: string; port: number; encryption: SmtpEncryption } | null> = {
  GMAIL: { host: "smtp.gmail.com", port: 587, encryption: "STARTTLS" },
  SENDGRID: { host: "smtp.sendgrid.net", port: 587, encryption: "STARTTLS" },
  // SES's SMTP host is region-specific (e.g. email-smtp.us-east-1.amazonaws.com)
  // -- leave host blank for the admin to fill in, just default port/encryption.
  SES: { host: "", port: 587, encryption: "STARTTLS" },
  CUSTOM: null,
};

export function SmtpProviderFields({ settings }: { settings: SmtpSettings }) {
  const hostRef = useRef<HTMLInputElement>(null);
  const portRef = useRef<HTMLInputElement>(null);
  const encryptionRef = useRef<HTMLSelectElement>(null);

  function handleProviderChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const preset = PROVIDER_PRESETS[e.target.value as SmtpProvider];
    if (!preset) return;
    if (hostRef.current) hostRef.current.value = preset.host;
    if (portRef.current) portRef.current.value = String(preset.port);
    if (encryptionRef.current) encryptionRef.current.value = preset.encryption;
  }

  return (
    <>
      <label className="flex flex-col gap-1 text-sm">
        Provider
        <select
          name="provider"
          defaultValue={settings.provider}
          onChange={handleProviderChange}
          className="rounded-md border border-border bg-surface px-3 py-2"
        >
          <option value="GMAIL">Gmail</option>
          <option value="SENDGRID">SendGrid</option>
          <option value="SES">AWS SES</option>
          <option value="CUSTOM">Custom</option>
        </select>
        <span className="text-xs text-muted">
          Picking a provider fills in its SMTP host/port below — edit them if needed.
        </span>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        SMTP Host
        <input
          ref={hostRef}
          name="host"
          defaultValue={settings.host}
          placeholder="e.g. smtp.gmail.com"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Port
          <input
            ref={portRef}
            name="port"
            type="number"
            min="1"
            max="65535"
            defaultValue={settings.port}
            required
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Encryption
          <select
            ref={encryptionRef}
            name="encryption"
            defaultValue={settings.encryption}
            className="rounded-md border border-border bg-surface px-3 py-2"
          >
            <option value="STARTTLS">STARTTLS</option>
            <option value="SSL">SSL</option>
            <option value="NONE">None</option>
          </select>
        </label>
      </div>
    </>
  );
}
