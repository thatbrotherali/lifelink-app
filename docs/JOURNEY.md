# The journey: how LifeLink looks, moves and leads (stage 6, 27 Dec 2026)
Read with SPEC sections 2 and 15 to 20. Where they differ, this one applies. It comes from an audit of six journeys, a study of
public service apps, and a check of what browsers really support.

## The idea: the link
The member stands in the middle, linked to what their country and community hold: Get help, Local works, Learn, Health, People, Community.
That ring is Home. In the middle is My record. The two rings of the logo are the sign for one link between two people, `LinkMark`:
- `open` two dashed rings apart: nobody there yet. `asked` touching: one acted, the other has not answered. `linked` joined: both acted.
  `broken`: could not be checked. Words always say the same beside it. SOS never uses it, and it never claims to prove who someone is.
Boldness goes there and nowhere else. The rest is quiet: flat colour, rows and tiles, one filled button per screen.

## What the member chooses comes first (owner, 27 Dec 2026)
Help is there when it is needed, but nobody should have to have a problem to be welcome. Someone who is bored, wants to reach a friend or
wants to buy something gets the same care: it is one of four wishes on Home, and that page then has only that in mind. Enjoying,
contacting and buying never lead through help pages, and help never advertises.

## Rules for every screen
1. **One main action**, filled, near the top or where the thumb is. All others outlined or quiet. Never two filled buttons.
2. **Help before caveats.** What the member came for comes first; limits and disclaimers come after it, short, once.
3. **Say the main point first.** Short sentences, common words, active verbs. At most about 60 words before the first thing to do.
4. **One word for one act**: "Save" keeps something the member typed. "Keep" keeps something found. "Send" leaves the device. "Done" ends.
5. **Never lose what was typed.** Forms save a draft by themselves and say so. Coming back continues.
6. **Endings count.** Finishing something real ends in `Finish`: what is done, what it is good for, one next step. No points, streaks,
   confetti, percentages of a person, "we miss you", or counts of days.
7. **Never a dead end.** An empty page says why, and offers one useful act.
8. **The member decides.** Nothing rearranges itself, starts by itself or sends by itself. Private things never show on Home.
9. The same thing looks the same: options are `Choice` tiles in `ll-choices`; things to open are `ListRow`; steps are `Steps`.
10. Motion says where something went or came from, once, under 250 ms, and only `opacity`, `translate`, `scale`. None is needed to understand.
    Reduced motion shows the end state. No blur, glow, glass or gradients. No parallax.
11. Text to read has `Listen` (a voice on the device only; not shown without one).
12. 320 px wide, 200% text, keyboard, forced colours, dark theme, no connection: all work. Targets 48 px. axe finds nothing.

## Shared pieces (`@/ui`)
`Ring`, `SeatFace`, `LinkMark`, `Steps`, `Finish`, `Listen`, `Choice`, and `resumes()` in `@/core` for what comes next.
Colours besides the areas: `--help`, `--works`, `--community`, each with `-soft`.

## Not done, and why
- Moving whole pages (view transitions on the page): it swallowed taps in our test, also on SOS.
- Vibration tricks on iPhone, glass, scroll effects, chat as the only way in, feeds that arrange themselves.
- **Review needed before a public launch:** "I feel unsafe" (`/services/events/support`), the "Violence and abuse" topic, and what
  Ask or find shows for violence were written without a domestic violence worker. One has to read and approve them.
