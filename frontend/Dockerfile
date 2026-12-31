# syntax=docker/dockerfile:1
FROM node:22-alpine AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM base AS builder
WORKDIR /app
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
# Cloudflare Turnstile site key (public; CF-01). Empty = no CAPTCHA widget.
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ENV NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# PAY-01: a fixed Server Actions key (GitHub secret NEXT_SERVER_ACTIONS_ENCRYPTION_KEY,
# passed as a BuildKit secret) keeps action ids the same from one build to the
# next. Without it Next makes a random key per build, and every deploy breaks
# Buy/verify on pages that were open at the time. Missing secret = today's
# behaviour. Note: Next writes the key into .next/server/server-reference-manifest.json,
# so it IS in the image and the BuildKit/gha cache (as the random key is today).
# This app only uses module-level "use server" files, so nothing is encrypted with
# it; it only fixes action ids, which are public in the site's JavaScript anyway.
# The secret doesn't change the layer cache key: setting or rotating it takes
# effect on the next build that recompiles the frontend (a frontend change, or a
# run without cache).
RUN --mount=type=secret,id=next_actions_key,required=false \
    if [ -s /run/secrets/next_actions_key ]; then \
      export NEXT_SERVER_ACTIONS_ENCRYPTION_KEY="$(cat /run/secrets/next_actions_key)"; \
    fi; \
    npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
RUN mkdir .next && chown nextjs:nodejs .next

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
