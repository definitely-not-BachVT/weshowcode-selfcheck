# Founder memo (DRAFT, max 1 A4)

> Headings are PROVISIONAL. The booklet's 5 questions are not in the repo. Map each section to its real question before submitting.
> Lines tagged [VERIFIED] were seen directly. Lines tagged [HYPOTHESIS] are not yet checked with users. Delete tags before submitting.

**Team:** <team name> · **Direction:** Enhance · **Prototype:** <link>

## 1. What problem did we find? (Insight)
Organizers can host a contest on hustlyspace, but the flow stops at the listing. The form has no submission or scoring step, and Rounds & Timeline only hold a name, description and date. [VERIFIED] So teams submit through Drive and forms, and nobody tells them whether a draft is any good before the deadline. [HYPOTHESIS: confirm in interviews]
The live site also shows rough edges: the Categories filter shows 0 for every category, while 217 competitions are listed. [VERIFIED 18/12/2026]

## 2. What do we propose? (Solution)
**AI Self-Check.** A gate that runs beside the normal submission, with no deadline of its own. A participant pastes a draft and gets scored against the organizer's public rubric, with quotes from the draft and one "do this next" per criterion. They can re-run it as often as they like. Organizers switch it on, paste a rubric, set guardrails (what the AI must never reveal) and see an aggregate dashboard.
**Workspace (secondary).** One board per team per contest: tasks by round, a submission checklist taken from the rules, and a contribution log that feeds the profile.

## 3. Why is AI essential, not a chatbot on top? (Creativity / AI)
The AI does the judge's first pass: it reads the rubric and the draft and returns evidence per criterion. Without AI there is no feedback loop. It is advisory only; official judges decide the score. We rejected a FAQ chatbot because it adds no new capability.

## 4. Who pays, and how does it grow? (Vision)
Organizers choose: bring their own API key, or use hustly's key (hustly charges for usage). [HYPOTHESIS] The founder wants more users and 10k MRR; contests that offer Self-Check give participants a reason to come back before every deadline.

## 5. What would it take to ship? (Practicality)
Build in 1–3 months: month 1 the review gate, month 2 the organizer dashboard, month 3 the team board. Uses public or synthetic data only. Run Gemini on a billing-enabled project, because free-tier content may be used to improve products. Cost per 1,000 reviews: <fill in after measuring a real call>. Main risk: scores that feel arbitrary, so every score cites a quote and a rubric line.

## Not yet verified
- No user interviews yet (planned: 3–5, ideally one past organizer).
- The prototype's AI is simulated with keyword checks, not a live model.
