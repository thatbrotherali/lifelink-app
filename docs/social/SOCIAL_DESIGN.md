# Moments: social without the selling

Design for the next stage of People. Written 30 December 2026. Legal notes are not legal advice.

**Marks.** [read] = read through a web reading tool. [lead] = the lead saw it work from app.peopleoftheworld.net. [not opened] = general knowledge or a search result; check it. [judgement] = our view.

## 1. What the evidence supports
- **A break helps a little.** A trial paying people to leave Facebook for four weeks found more time with family and friends and better wellbeing, but less knowledge of the news [read, 1]. A larger one (about 35,000 people, six weeks) found small mood gains: 0.060 of a standard deviation for Facebook, 0.041 for Instagram. Instagram's did not survive correction for multiple tests [read, 2].
- **"Active good, passive bad" is too simple.** Across 141 studies most links were negligible. Active use went with more online support (r = .34) and wellbeing (.15), but also anxiety (.12). Passive use looked worse in general feeds, not in groups. Links, not causes [read, 3].
- **Not established here.** We opened no study on endless feeds, public counts, ranking, strangers messaging children, organising, mutual aid or memories. We leave out the first four as a precaution.

So never claim that Moments improves mental health.

## 2. What people would miss, ranked [judgement]
1. Talking with people you know (WhatsApp): Messages.
2. News and photos from family (Facebook, Instagram): **Moments**.
3. Asking for and offering help (Nextdoor): **Moments**.
4. Groups and events (Facebook): Community.
5. Learning how (YouTube, Reddit): Learn, **Follow openly**.
6. Public voices (X, Instagram): **Follow openly**.
7. Looking back (Facebook): **Memories**.
8. Support groups (Reddit), work contacts (LinkedIn): later.
9. Passing the time (TikTok): Enjoy.

## 3. Open networks
**Bluesky: use first.** Both calls work from our address with no key [lead]:
- Posts: `GET https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor={handle}&filter=posts_no_replies&limit=10`
- Find: `GET https://public.api.bsky.app/xrpc/app.bsky.actor.searchActors?q={words}&limit=10`
- Limits [not opened]. Post search (`app.bsky.feed.searchPosts`) is untested.

**Mastodon: second, after a test.**
- Find by exact address: `GET https://{server}/api/v1/accounts/lookup?acct={name}`. Works on mastodon.social with no key [lead], though the documents ask for a token [read, 4].
- Posts: `GET https://{server}/api/v1/accounts/{id}/statuses?exclude_replies=true&exclude_reblogs=true&limit=10`. Documented as open for public posts, 40 at most; a server may refuse [read, 4]. Untested from our address.

**Later; sign-in, limits, terms and browser access all [not opened]:**
- RSS: the feed's own address; no search. Probably needs a server.
- PeerTube: `/api/v1/video-channels/{name}/videos`; search `https://sepiasearch.org/api/v1/search/videos?search={words}`.
- Pixelfed: Mastodon-style addresses.
- Lemmy: `/api/v3/post/list?community_name={name}&sort=New`; `/api/v3/search?q={words}`.

Read current terms before release.

## 4. Law in Australia
**Age limit.** Age-restricted platforms must take reasonable steps to stop under-16s having accounts. A service is one when all of these are true (eSafety, updated 30 March 2026) [read, 5]:
1. Social interaction is the sole purpose or a significant one.
2. People can link or interact.
3. People can post.
4. It has a **recommender feature**, or an endless feed, public feedback (view or engagement counts) or time-limited material (stories, livestreams).
5. It is available in Australia, and not excluded.

Closed groups and direct messages count for 1 to 3. The messaging exclusion covers only services *mainly* for messaging, so do not rely on it. **Point 4 is our protection.** Two traps:
- "Endless" includes a feed that adds material at intervals **or when refreshed**. An end line alone is not enough.
- A recommender uses *any* information tied to an account to choose what to show. Followed voices might count. We found no exception for time order.

**To confirm.** The 2026 amending rules are marked no longer in force from 12 August 2026 [read, 6]. They may only have been merged: the Department's page still gives the feature test [read, 7]. It puts the top penalty at $109.2 million; eSafety's older page says $49.5 million [read, 7, 8].

**Wider duties.** A draft digital duty of care bill came out in September 2026. A policy tracker's headline says Parliament has since adopted it [not opened, 9]. eSafety codes: not opened.

**Design rules**
- No recommendations, public profiles or member search.
- No view, like, reply or follower counts.
- Nothing disappears on a timer. No livestreams.
- Follow openly is a **daily page**: made once a day when asked, 30 posts at most, no refresh.
- Children: no messages from strangers. Follow openly is for 16 and over; a tick box is not an age check. Child accounts wait for one.

## 5. The feature
**Moments** is a new tab in People. You share words, a photo or something you found with people you choose. Each gets their own copy, a reply is meant only for you, and the page ends. **Follow openly**, a page inside it, shows public voices you picked, once a day, in time order.

An audience is a **list** (Family, My street); "circle" already means the ring on Home.

| To work for real | Simulated or missing |
|---|---|
| Writing, lists, photos, Memories: kept on this device | Made-up example Moments, marked **Demo**, shown on request |
| Passing a Moment or reply as a file, or a QR code if short and without a photo | Nothing arrives by itself; the other person must open it |
| Opening a Moment someone passed on | Sender's name is **not verified** |
| Bluesky search and posts; Mastodon if its test passes | No replying to or posting on open networks |

**Next step, not in this version:** send through the member's own Matrix account, one message to each chat. This needs a small bridge in `src/core`.

## 6. Screens (390px, and 320px)
Follow the WCAG AA rules in SPEC section 2.

### A. Moments (`/moments`)
**Purpose:** see what people sent you.
1. "Small news from people you know."
2. Main action: **Share a moment**.
3. Links: "Open one you were sent", "Follow openly", "Memories".
4. Choice: "All", "Asks and offers".
5. Last 30 days, newest first. Each card: name ("Name not verified" if received), date, words, photo, found item, **Reply**. Your own say "For: Family".
6. End: "You're up to date." Button "See earlier" opens the month before as a new page.

**Empty:** "Nothing here yet. Share a moment, or open one you were sent." Button "See an example".

### B. Share a moment (`/moments/new`)
**Purpose:** write it and choose who. **Main action:** "Check and share".
1. "What kind?" News, I need help, I can help, Something I found.
2. "Your words" (500 characters).
3. "Add a photo". Note: "We remove the place where it was taken." "Describe the photo for people who cannot see it."
4. For something found: "What is it?" and "Link (if there is one)".
5. "Who is it for?" with lists and people. Nothing is ticked at the start.
6. For help: "Do not put your address here."

**No lists yet:** "Make your first list. Only you can see it." Button "Make a list".
**Errors:** "Write a few words or add a photo." "Choose who it is for."

### C. Check and share (`/moments/item/:id/share`)
**Purpose:** see the exact copy before it leaves.
1. The Moment as others will see it.
2. "For: Mum, Ben, Aisha." "Nobody is told who else you chose."
3. Main action: **Share the file**.
4. "Show a code" (if it fits).
5. "LifeLink does not send it for you yet. Pick each person in the next step."
6. "You cannot take a copy back."

Never say "Sent" or "Delivered".

### D. Open one you were sent (`/moments/add`)
**Purpose:** bring in a Moment or reply. **Main action:** "Choose a file". Also "Scan a code" and "Paste a code".
Preview: "This says it is from Ben. LifeLink cannot check that." Buttons "Keep it", "Do not keep it".
**Errors:** "This is not a LifeLink moment." "This file is damaged. Ask for it again."

### E. One Moment (`/moments/item/:id`)
**Purpose:** read and answer. **Main action:** "Reply to Ben" (on a request: "I can help").
1. The full Moment.
2. "This reply is for Ben." Button "Make my reply" leads to screen C, for Ben only.
3. On your own: replies you opened, oldest first. For help: "This is sorted".
4. "Remove from this device", then: "Remove it here? Other people keep their copies."

**Empty:** "No replies opened yet."

### F. My lists (`/moments/lists`)
**Purpose:** decide who belongs where. **Main action:** "Make a list". Each row shows a name and its people. "People are not told they are on a list."
**Empty:** "No lists yet. Try Family, Friends or My street."

### G. Memories (`/moments/memories`)
**Purpose:** look back, only when you choose. **Main action:** "Look at a month".
Moments from this date in past years, then a list of months. Each has "Do not show this in Memories". No alerts.
**Empty:** "Moments from past years will be here."

### H. Follow openly (`/moments/follow`)
**Purpose:** read public voices you picked. 
1. "Public posts from voices you choose. They are not LifeLink members."
2. First time, for each network: "To do this, your device contacts Bluesky. Bluesky sees your internet address, what you search for and the names you follow. LifeLink sends nothing else." Buttons "Contact Bluesky", "Not now". Each Mastodon server is asked about by name.
3. First time: "Are you 16 or over?" No: "This part is for people of 16 and over for now."
4. Main action: **Get today's page**. The posts, newest first, each with name, network, time, plain text and "Open on Bluesky". "Show picture" loads it on tap and says who is contacted.
5. End: "That is today's page. The next one is ready tomorrow."
6. "Voices I follow": "Add a voice", "Stop following".

**Empty:** "You follow no one yet. Add a voice you trust."
**Offline:** "No connection. Here is your last page."
**One failed:** "We could not reach mastodon.social. The rest is here."

### I. Add a voice (`/moments/follow/add`)
**Purpose:** choose one voice. **Main action:** "Follow".
Bluesky: "Search by name", 10 results in Bluesky's order. Mastodon: "Type the full address, like name@server". Then: "Anyone can use any name. Check that this is the right one."
**No results:** "No one found. Check the spelling."

## 7. Data shapes (module `moments`, area `people`, placement `tab`)
```ts
type Kind = 'news' | 'need' | 'offer' | 'found';
interface MomentCopy {                 // shared
  id: string; from: string; at: string; kind: Kind; text: string;
  photo?: { type: 'image/jpeg' | 'image/png'; data: string; alt: string };
  found?: { title: string; link?: string };       // https only
}
interface Moment {                     // stays here
  copy: MomentCopy; own: boolean; addedAt: string;
  audience?: { lists: string[]; people: string[] };
  sorted?: boolean; noMemory?: boolean; demo?: true;
}
interface Reply { id: string; momentId: string; from: string; at: string; text: string }
interface PeopleList { id: string; name: string; people: { id: string; name: string }[] }
interface Voice { id: string; network: 'bluesky' | 'mastodon'; server?: string; handle: string; name: string }
interface DailyPage { day: string; madeAt: string; posts: PublicPost[]; failed: string[] }
interface PublicPost { id: string; voiceId: string; at: string; text: string; link: string; pictures: { url: string; alt: string }[] }
```
**Building notes**
- File format `lifelink-moment`, version 1. Check input as strictly as `community/exchange.ts`. Limit 2 MB; photo 1280px on its longest side.
- Move `preparePhoto` (drops hidden details) from Messages to `src/core`.
- Stores are `standard`, so the tab says: "Kept on this device. Anyone who can open it can read this."
- Network calls: no cookies, no referrer, 10-second limit, only after consent.
- Turn Mastodon's HTML into plain text; never insert it. Leave out reposts and anything marked sensitive. Respect Bluesky's label for "signed-in readers only" [not opened].

## 8. Left for a server
Delivery; verified names; taking back a copy; reporting and blocking; age checks; RSS; support groups with moderators.

## 9. Check before release
1. The daily page cannot be made twice in a day, and scrolling never adds posts.
2. Nothing is contacted before "Contact ..." is pressed.
3. The shared file holds no list names and no other recipients.
4. A lawyer confirms section 4, for the whole of LifeLink, including read receipts, poll totals and News debates.

## Sources
1. Allcott and others, [The Welfare Effects of Social Media](https://www.nber.org/papers/w25514) (summary page read)
2. Allcott and others, [Effect of Deactivating Facebook and Instagram](https://nber.org/system/files/working_papers/w33697/w33697.pdf), 2025
3. Godard and Holtzman, [meta-analysis of 141 studies](https://doi.org/10.1093/jcmc/zmad055) ([record and abstract](https://api.crossref.org/works/10.1093%2FJCMC%2FZMAD055) read, not the full paper)
4. Mastodon, [accounts API](https://docs.joinmastodon.org/methods/accounts/)
5. eSafety, [How to assess a service](https://esafety.gov.au/about-us/industry-regulation/social-media-age-restrictions/assessment)
6. Federal Register of Legislation, [F2026L00370](https://www.legislation.gov.au/F2026L00370) (details page only; rule text not opened)
7. Department of Infrastructure, [Social media minimum age](https://infrastructure.gov.au/media-communications/internet/online-safety/current-legislation/social-media-minimum-age)
8. eSafety, [questions and answers](https://www.esafety.gov.au/about-us/industry-regulation/social-media-age-restrictions/faqs) (December 2025 version)
9. Not opened: [draft duty of care bill](https://www.infrastructure.gov.au/media-communications/internet/online-safety/online-safety-amendment-digital-duty-care-bill-2026-exposure-draft); [tracker entry on adoption](https://digitalpolicyalert.org/event/46190-parliament-adopted-online-safety-amendment-digital-duty-of-care-bill-2026-including-content-moderation-authority-governance)
10. Not opened: Bluesky [getAuthorFeed](https://docs.bsky.app/docs/api/app-bsky-feed-get-author-feed) and [rate limits](https://docs.bsky.app/docs/advanced-guides/rate-limits)
