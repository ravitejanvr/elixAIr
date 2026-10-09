# ElevenLabs Voice Agent Setup (ElevenLabs voice migration)

`ClinicalInteraction.tsx` now drives voice through ElevenLabs Conversational AI
agents (`useConversation`) instead of the old `useScribe` STT + manual TTS cascade.
This is manual, account-level setup this repo's code cannot do on its own — nothing
here grants new access or runs any command against ElevenLabs.

## 1. Create one agent per language

Create **four** agents in the ElevenLabs dashboard (Agents Platform), one per
language in `SupportedLanguage` (`en`/`hi`/`te`/`ta` — **not** `ur`; that's a
different, unrelated language set used only by `PatientSelfIntake.tsx`'s own
`Lang` type).

For each agent:

- **LLM → Custom LLM**. Server URL: `${SUPABASE_URL}/functions/v1/elevenlabs-custom-llm`.
  Same URL for all four agents — language is carried in the request, not the URL
  (see step 3).
- **Custom LLM → Headers**: add `Authorization: Bearer <ELEVENLABS_CUSTOM_LLM_SECRET>`
  (the same value as the Supabase secret in step 4 below — this is what the edge
  function checks instead of a Supabase JWT, since your agent has no Supabase
  session).
- **First message** (static, spoken immediately on connect — matches
  `getSystemMessage("greeting", lang)` in `translations.ts`, which the local engine
  still records into the chat transcript via `startVoiceSession()`, so the two stay
  in sync):

  | Lang | First message |
  |---|---|
  | en | Hello, what brings you in today? |
  | hi | नमस्ते, आज आपको क्या तकलीफ है? |
  | te | నమస్కారం, మీకు ఈ రోజు ఏమి సమస్య ఉంది? |
  | ta | வணக்கம், இன்று உங்களுக்கு என்ன பிரச்சனை? |

- **System prompt**: must start with a literal `Language: <code>` line (e.g.
  `Language: te`), followed by anything else you want — this is how the stateless
  custom-LLM endpoint knows which language to pass to `clinical-entity-extraction`
  (see `_shared/elevenlabs_llm_adapter.ts`'s `detectLanguage`). This is a convention
  this repo's own code defines and parses — there's no ElevenLabs-side requirement
  to satisfy here, just don't drop the line.
- **Voice**: pick whatever ElevenLabs voice you judge to sound best for that
  language — this is exactly the piece CLAUDE.md flags as unverified (Telugu/Hindi
  TTS quality via ElevenLabs vs. the Google Cloud TTS this migration retires from
  the voice path). Judge quality after deploying, per the decision already made to
  migrate all four languages up front.
- **Client tools**: register one tool:
  - Name: `sync_extracted_context`
  - Description: "Sync clinically-extracted entities from this turn into the
    client's session state."
  - Parameters: match `ExtractedEntities`
    (`src/services/conversation_engine/llm_extraction.ts`) — `symptoms` (array of
    `{name, original_text?}`), `duration`, `severity`, `associated_symptoms`,
    `risk_factors`, `medications`, `allergies`, `age`, `sex`, `negations`.
  - Leave **"Wait for response"** off (the default) — this tool is a fire-and-forget
    side effect (merging entities + running the clinical pipeline client-side); it
    does not return anything the agent should speak.

## 2. Record the four agent IDs

After creating each agent, ElevenLabs gives you its agent ID. Add these as `VITE_`
env vars (the app reads them via `import.meta.env`, same pattern as
`VITE_SUPABASE_URL`):

```
VITE_ELEVENLABS_AGENT_ID_EN=...
VITE_ELEVENLABS_AGENT_ID_HI=...
VITE_ELEVENLABS_AGENT_ID_TE=...
VITE_ELEVENLABS_AGENT_ID_TA=...
```

`getAgentId()` (`translations.ts`) throws rather than silently falling back if one
of these is missing — same "no silent degradation" posture as the TTS router it
replaces.

## 3. Configure the shared secret

Add a Supabase edge function secret (not a `VITE_` var — this one is never sent to
the browser):

```
ELEVENLABS_CUSTOM_LLM_SECRET=<a long random value you generate>
```

Use the same value as the `Authorization: Bearer ...` header configured on each
agent in step 1. `elevenlabs-custom-llm/index.ts` rejects any request whose
Authorization header doesn't match.

## 4. Things this repo could NOT verify before you deploy

Flagged explicitly per CLAUDE.md's rule against claiming a check passed without
running it somewhere that could reach what it needs — this sandbox has no
microphone/speaker and cannot reach `elevenlabs.io` at all (outbound network
restriction), so none of the following were tested:

- **Whether the agent speaks anything at all.** `toOpenAiResponse()` returns BOTH
  `message.content` (the spoken reply) and a `tool_calls` entry in the same
  response. Whether ElevenLabs' custom-LLM integration speaks `content` immediately
  in that case, or waits for the client tool's result before speaking (strict
  OpenAI two-call tool semantics), could not be confirmed from this sandbox —
  ElevenLabs' own docs were unreachable here. **Test this first**, before anything
  else: if the agent goes silent after the first user utterance, this is why.
- Actual voice quality for any language, especially Telugu/Hindi (the known,
  previously-flagged risk).
- Actual barge-in/interruption feel.
- Actual latency — the custom-LLM endpoint is non-streaming (always returns a
  complete JSON body), which may make the first word of audio noticeably slower
  than ElevenLabs' own native LLM. Worth revisiting if it feels sluggish.

## 5. A known, accepted behavior change (not a bug)

In the old cascade, a must-not-miss safety escalation was *spoken immediately*,
same turn — `getLastResponseText()` picks up whatever message was added last, and
`emitSafetyAlerts()` ran after the ordinary reply. In the new architecture, the
agent's spoken reply is generated before the client-side safety pipeline runs, so
there's no path for an escalation to interrupt that same turn's speech. It still
appears instantly in the chat transcript and the right-hand panel (unchanged) — it
just isn't guaranteed to be spoken aloud. This was raised explicitly and the
decision was to accept it for now and revisit if real deployment testing shows it
matters. See `ConversationEngine.applyVoiceAgentEntities`'s doc comment.
