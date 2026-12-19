/** Machine tokens by scope (P10-11): /api/admin/service-tokens. Only "content" exists for now. */
export type ServiceTokenScope = "content";

export type ServiceToken = {
  scope: ServiceTokenScope;
  label: string;
  has_token: boolean;
  hint: string | null;
  created_at: string | null;
  created_by_name: string | null;
  last_used_at: string | null;
};

/** Returned once, when a token is made: the only time the plaintext token leaves the server. */
export type ServiceTokenCreated = ServiceToken & { token: string };
