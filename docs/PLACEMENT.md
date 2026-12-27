# Find your starting point

The owner's request (27 Dec 2026): over a member's first two or three sessions, a short test finds their educational and
operational level and so the best first learning path. **It must learn the most from the fewest questions.** It covers maths,
science, language and the other standard subjects, from first steps to the end of school.

## For the member
- Invited on the Learn front page and never required. Stop at any moment; it continues where it was.
- Three short sessions of at most 7 questions, about 3 minutes each. Later sessions may be shorter, or not needed.
- Called "Find your starting point". Never "test result", "grade", "fail", "low" or a school year. Never compared with others.
- "I don't know this yet" is always there and is a good answer: it counts as not known, without the chance of a lucky guess.
- No clock is shown and nothing is timed out. No right/wrong during a session; at the end each question can be looked at with why.
- "Read it to me" where the device has a voice that works on the device itself (`voice.localService`).
- It opens with one sentence and one button. Each question about the member has its own screen; a tap answers it.
- After each session: first one recommended lesson and why; then a line for each subject so far. Closed until opened: one to three real
  lessons, how sure it is, how the member answered, the questions, and
  "Easier" / "Harder", which the member can always use. The member's choice wins over the estimate.
- Session 1 opens with two questions that are not a test: what they want to do first, and whether they learn as an adult or
  a young person. Do not ask for an age. Young people get lessons made for them.
- Everything stays on this device, is never shown on Home beyond "Find your starting point: continue", and can be deleted.

## Subjects and bands
Subjects: `language` (reading, vocabulary, grammar, in English), `maths`, `science`, `world` (history, geography, how
society works), `digital` (using devices and the internet: the operational level).
Bands 1 to 6. School years are for writers only, never shown: 1 = years 1-2, 2 = years 3-4, 3 = years 5-6, 4 = years 7-8,
5 = years 9-10, 6 = years 11-12 and ready for college. For `digital`: 1 first touches, 2 everyday use, 3 confident,
4 organising and judging, 5 troubleshooting and tools, 6 technical.
Members never see a band or a level. They see what to begin with, in words of its own for each subject and band (`learn.place.at.*`),
such as "Percentages and ratios", taken from what the questions there are about.

## The method
- Ability is a normal distribution over five subjects at once, with correlation between subjects, so an answer in maths also
  says a little about science. That is what saves questions.
- Difficulty b = band - 3.5 on the same scale (spacing may be tuned). Chance of a right answer: c + (1 - c) * logistic(a * (theta - b)),
  c = 1 / number of options; "I don't know" uses c = 0 and counts as not right.
- Next question: the one expected to lower the total uncertainty most, among unused ones, with every subject touched early,
  no more than two in a row from one subject, and a first question that most people can answer.
- Stop a session at 7 questions, or earlier when no subject would gain enough. Stop altogether when every subject is sure enough.
- Judge it by simulation: thousands of made-up learners with known levels. Report questions used, share within one band,
  and the same for a plain fixed test of equal length.
- **Honesty:** the difficulties are the writers' judgement until real answers have been collected. Say so in the app and in the code.
- What it notices about the way someone works comes only from what they do in the test: time taken, answers changed, listened
  or read, "don't know". Report it as plain facts ("You listened to 4 of 7 questions"), never as a trait, and use it only to offer
  settings such as reading aloud or larger text.

## The camera (final version, not built)
The owner wants the camera to help judge method, focus and understanding in the final version. The prototype does not use the
camera; the page "How this works" may say that it is planned. Conditions before it is built: asked each time, off by default,
never needed, processed on the device with no recording, and checked by education and disability experts. Reading emotions
from faces in education is banned in the EU (AI Act, Article 5(1)(f)), so it must not infer emotion.

## Data shared by the three pieces of work
`src/modules/learn/start/questions/<subject>.json`: an array of
```ts
interface Question {
  id: string;            // "<subject>-<band>-<number>", e.g. "maths-3-2"
  subject: 'language' | 'maths' | 'science' | 'world' | 'digital';
  band: 1 | 2 | 3 | 4 | 5 | 6;
  skill: string;         // short, for writers: "fractions of an amount"
  passage?: string;      // text to read first, at most 90 words
  figure?: { kind: 'table'; caption: string; head: string[]; rows: string[][] }
         | { kind: 'bars'; caption: string; bars: { label: string; value: number }[] }
         | { kind: 'fraction'; caption: string; parts: number; shaded: number };
  prompt: string;
  options: { text: string; right: boolean }[];  // exactly 4, one right; "I don't know" is added by the app
  why: string;           // why the right one is right, at most 35 words
}
```
`src/modules/learn/start/paths.json`: `{ [subject]: { [band]: { adult: string[]; young: string[] } } }`, one to three catalogue ids or
`course:<id>` each, best first.
