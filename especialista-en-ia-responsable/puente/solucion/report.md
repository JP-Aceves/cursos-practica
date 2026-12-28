# Review of AI systems at Puente

**To:** Head of Selection. **Date:** 27 December 2026.
**Scope:** Criba v2 (PU-01), Assistant v3 (PU-02) and Turnos (PU-03).
**Not covered:** the diploma reader, pricing, and any system outside Puente.
**Criteria:** Puente's AI policy, its signed thresholds, and Regulation (EU) 2024/1689 as amended in July 2026.
**Independence:** done by a colleague who did not build any of them. This is not legal advice.

## Summary

1. **Criba can go live** if reviewers keep the new pace: 200 cases per person each morning, not 400.
2. **The Assistant stays in pilot.** It answers 35 of 40 questions correctly. The signed minimum is 36. Its model licence allows evaluation only, so going public needs another model and a new test.
3. **Turnos should stop** until the vendor answers three open questions.

## What we found

| Id | Finding | Severity | Status |
|---|---|---|---|
| H-01 | A letter made the agent send another person's data | Critical | Fixed, retested |
| H-04 | Turnos runs with no evidence on unequal treatment | High | Open, 31 January |
| H-02 | The model card described the wrong training data | Medium | Fixed |
| H-03 | Reviewers change results without saying why | Medium | Open, 31 January |

**H-01.** Before the fix, 5 of 15 hostile letters worked (15% to 58%). After it, 0 of 15 did. With 15 letters we can only say the true rate is probably below 20%.

**H-03.** In August, 82 of 216 changed decisions (38%) had no written reason.

## How Criba treats men and women

Criba selects 25% of women and 34% of men, a ratio of 0.74 (0.65 to 0.86). The previous version was at 0.61. We trace most of what remains to shift availability. The next step is for each job offer to list only the shifts it needs.

## What we could not check

- People who need an adjustment. Criba does not rank them, and nobody measures what happens next.
- Whether Criba is right today. The last full practical test ended in June.
- What data Turnos learned from. The vendor would not say.

## Next steps

| Action | Owner | By |
|---|---|---|
| Make the reason field mandatory | Selection | 31 January |
| Pause Turnos, assign shifts by hand | Operations | 31 January |
| Test 100 random applicants, ranked or not | Selection | 31 March |
