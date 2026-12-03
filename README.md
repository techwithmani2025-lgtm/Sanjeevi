# Sanjeevi 🌿🤖 Health helper robot

A friendly, minimal web app where students chat with **Sanju**, a cartoon robot that answers **only** first-aid and everyday health questions. Built with Next.js + Gemini (via OpenRouter) + Supabase.

## What it does
- Welcome screen → chat-style onboarding: **name → age → health issues** (tap chips or type)
- Greets the user by name: "Hi Ravi! How are you today?"
- Answers only health / first-aid questions. Anything else (maths, coding, homework, personal questions) gets a polite "I can't answer that"
- Emergency words → tells the user to call **108 / 112** first
- Simpler language + "tell a parent/teacher" for users under 18
- Remembers the user on the same device (localStorage), saves profiles + chats to Supabase
- API key stays on the server (never sent to the browser)

## Project structure
```
app/page.tsx            Welcome + onboarding + chat UI
app/api/chat/route.ts   Calls OpenRouter, blocks off-topic answers, saves to Supabase
app/api/profile/route.ts Saves name/age/health issues
lib/prompt.ts           The rules that limit Sanju to health topics
components/Robot.tsx    Animated robot mascot (SVG)
supabase/schema.sql     Database tables, run once in Supabase
```

## Environment variables
| Name | Where to get it |
|---|---|
| `OPENROUTER_API_KEY` | https://openrouter.ai/keys |
| `OPENROUTER_MODEL` | Optional, default `google/gemini-3.6-flash` |
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` key (secret!) |

## Run locally
```bash
npm install
cp .env.example .env.local   # fill in your keys
npm run dev                  # open http://localhost:3000
```

## Deploy
1. **Supabase**: New project → SQL Editor → paste `supabase/schema.sql` → Run.
2. **Vercel**: Add New → Project → import this GitHub repo → add the env variables → Deploy.
3. Test: ask "how to treat a small burn?" (should answer) and "what is 25 x 4?" (should refuse).

To change what Sanju is allowed to talk about, edit `lib/prompt.ts`.
