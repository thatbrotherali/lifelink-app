# Media sources for LifeLink

30 December 2026. Australia first, then the United States.

## How far to trust this

- **Opened at source (2):** the [Apple Search API page](https://performance-partners.apple.com/search-api) and the [Openverse terms](https://docs.openverse.org/terms_of_service.html), read through a page reader that summarises. Read the originals before relying on exact wording.
- **Tried, no text returned (1):** the [Internet Archive terms](https://archive.org/about/terms).
- **Marked †:** from general knowledge, not opened. Check before release. Sizes are all †, rounded, and not dated.
- **Browser use:** the main LifeLink team reports that the six joined sources answer from a browser. This paper did not test any endpoint: the workspace blocked the calls. No query below was run by us.

Tiers: **A** search and play inside. **B** search inside, open outside. **C** link only. **D** needs a deal, a key that must stay secret, or a server.

## 1. Joined in the one search box

| Source | Holds | Endpoint and example | Key | Tier |
|---|---|---|---|---|
| [Internet Archive](https://archive.org/) | Films, concerts, open music, audiobooks. Millions of items † | `https://archive.org/advancedsearch.php?q=collection:librivoxaudio AND title:(alice)&fl[]=identifier&fl[]=title&rows=20&output=json`, then `https://archive.org/metadata/{id}` and `https://archive.org/download/{id}/{file}` | No † | A |
| [LibriVox](https://librivox.org/) through the Archive | About 20,000 volunteer audiobooks † | As above | No † | A |
| [Apple podcast search](https://performance-partners.apple.com/search-api) | Millions of shows † | `https://itunes.apple.com/search?term=science&media=podcast&country=AU&explicit=No&limit=20`, then `https://itunes.apple.com/lookup?id={id}&entity=podcastEpisode` † | None mentioned | A |
| [Radio Browser](https://www.radio-browser.info/) | Tens of thousands of stations, listed by volunteers † | `https://all.api.radio-browser.info/json/stations/search?countrycode=AU&tag=public radio&hidebroken=true&is_https=true&limit=20` | No † | A, reviewed stations only |
| [Openverse](https://openverse.org/) | Hundreds of millions of open pictures † | `https://api.openverse.org/v1/images/?q=australian wildlife&license=cc0,pdm,by,by-sa&mature=false&page_size=20` | Registration rules apply; anonymous use † | A |
| [NASA](https://images.nasa.gov/) | Over 100,000 pictures and films † | `https://images-api.nasa.gov/search?q=apollo moon&media_type=video&page_size=20`, then `https://images-api.nasa.gov/asset/{nasa_id}` | No † | A |
| [Open Library](https://openlibrary.org/) | Millions of book records; far fewer open to all † | `https://openlibrary.org/search.json?q=dickens ebook_access:public&limit=20&fields=key,title,author_name,ia,cover_i,ebook_access` | No † | B |

## 2. What the code must obey

### Apple podcasts: the strictest

From the Apple page:

1. Artwork and previews may promote store content only, on a page about that content, close to a store badge that links to it. They may not be used as entertainment in their own right or to promote anything else.
2. About 20 calls a minute, which Apple may change. Big sites are told to cache results.
3. `country` is required. `explicit` starts as `Yes`, so `explicit=No` must always be sent.
4. For cross-site pages Apple documents `callback` (JSONP). A plain `fetch` works, according to the main team, but that is not promised. Do not switch to JSONP: it would run Apple's script inside LifeLink.

**Gap in the code today:** covers appear on shelves and in search, with no badge. Either show no Apple artwork (a plain LifeLink cover costs nothing), or add the official badge and link wherever covers appear. The first is safer until Apple confirms that podcast covers from a non-affiliate are welcome.

**Also:** `country` is fixed to `AU` in `libraries.ts`. Use the member's country.

### Openverse

From its terms:

1. Say prominently that LifeLink was made with Openverse and is neither endorsed nor certified by it. Put this on the picture shelf and results, not only on an item's page.
2. Credit each work as its licence asks: title, maker, licence with link, source link.
3. Openverse does not check licences. The user of a picture must.
4. Keep to the rate limits, do not use several machines to avoid them, and do not copy the catalogue.
5. Fees may be charged for commercial or heavy use. LifeLink belongs to a company, so ask first.

**Gap:** no licence filter is sent. Add `license=cc0,pdm,by,by-sa` † to leave out NonCommercial and NoDerivatives works. Anonymous limits are low † and counted per address, so people on one library or school network could run out together.

### Internet Archive

1. Its terms, as we remember them, offer the collections for scholarship and research †. That is not a clear yes to an entertainment app. **Ask in writing.** This is the most important open question, because films, music and audiobooks all depend on it.
2. Licence marks are typed in by whoever uploads. A mark is a claim, not proof.
3. "Public domain" usually means in the United States. In Australia a work can still be protected, often until 70 years after its maker died †. Many older American films lost protection only through paperwork there †.
4. **Gap:** the film query requires a Creative Commons address, but the music and audiobook queries do not. If "with licence only" is the rule, add `AND licenseurl:*creativecommons*` for `netlabels`, and expect fewer results.
5. **Gap:** `*creativecommons*` also lets in NonCommercial licences. A company hoping for public money is an uncertain case. Safest: leave out `*nc*`.
6. Live concerts (`etree`) are there because bands allow free, non-commercial sharing †. Keep them free, uncut, and never counted towards anything paid.

### Radio Browser

1. It is an open directory, and anyone can add to it †. It does not clear rights: a listed stream is not permission.
2. **Reasons not to use it openly:** commercial stations carry ads, and SPEC section 12 says radio is a short, hand-picked list, not an open directory. Use it to find a working address for stations that we have reviewed (keep a list of `stationuuid`), or change the SPEC on purpose.
3. The BBC shelf should wait: the BBC limits who may carry its streams †. The ABC's terms are not confirmed either †. **Since 30 December 2026** LifeLink lists ABC stations but plays none: each opens in ABC listen until the ABC answers our letter of that day. The rule is in `src/modules/media/elsewhere.json`; take the owner out of it to play its stations again.
4. The project asks apps to report each play †. SPEC forbids sending play counts, so do not.
5. Station logos come from each station's own site, so loading a list shows the member's internet address to many senders. Leave them out.

### Open Library

1. Show only `ebook_access:public`. Other books need an Archive account or cannot be opened †.
2. No bulk use. Covers have their own limit †; asking by cover number, as the code does, is the right way †.
3. "Public" is judged under United States law †. Say so.

### NASA

1. Mostly free of copyright in the United States, but some items contain other people's music, pictures or film †. Show any credit in the description.
2. Name NASA as the source. No NASA logo, and nothing that suggests endorsement †.

## 3. Showing results together

- **Order of kinds:** films, music, radio, podcasts, audiobooks, books, pictures, space. Three of each, then "See all".
- **Search only on a button press.** One search sends the words to several organisations, so name them first and keep each answer for the visit.
- **Show what has arrived.** One failure must not empty the page.
- **On each result:** title, maker, source, licence, "opens outside".
- **Duplicates:** compare title and maker in lower case, without marks, a leading "the", or "(version 2)". Merge only within a kind. Keep the copy with a licence, then the one that plays inside. For books and audiobooks, show one title with "Read" and "Listen".

## 4. Shelves that need no search

These exist in `shelves.json`. A person should look at the first 20 results of each before release; better still, freeze a checked list of identifiers.

| Shelf | Query | Verdict |
|---|---|---|
| Silent films | `collection:silent_films` | Keep, check by hand |
| Classic films | `collection:feature_films AND year:[1920 TO 1970]` | Highest rights risk. Use a checked list |
| Everyday life | `collection:prelinger` | Contains sponsored and advertising films †. Add `AND NOT subject:(advertising OR commercials)` |
| Audiobooks for children | `collection:librivoxaudio AND subject:children` | Keep. Warn about old, racist words |
| Australian stories | `collection:librivoxaudio AND creator:(Paterson OR Lawson)` | Keep |
| Open jazz, open calm | `collection:netlabels AND subject:jazz` (or `ambient`) | Keep, add the licence filter |
| Moon, Mars, Earth | NASA `apollo moon`, `mars rover`, `earth from space` | Strongest and safest |
| Australian wildlife | Openverse `australian wildlife` | Keep, add the licence filter |
| Podcasts: science, history | Apple `science`, `history` | Keep. Health advice needs named makers, not a search |
| Public radio | Reviewed stations only | Replace the open query |

**Children:** word filters miss things. `explicit`, `mature` and "marked explicit" rely on what makers declare. Do not offer a children's mode until every item in it has been approved by a person.

## 5.ed, not joined

All † unless linked above.

| Source | Tier | Why |
|---|---|---|
| Wikimedia Commons, Wikipedia | A | Best next addition: no key, documented for browsers with `origin=*`. `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=kangaroo filetype:video&gsrnamespace=6&prop=imageinfo&iiprop=url|extmetadata&format=json&origin=*`. No strong adult filter |
| Art Institute of Chicago | A | `https://api.artic.edu/api/v1/artworks/search?q=water&query[term][is_public_domain]=true&fields=id,title,image_id,artist_title`. Show public domain works only |
| The Met | A | `https://collectionapi.metmuseum.org/public/collection/v1/search?q=sunflowers&hasImages=true`. One more call for each item, so slow |
| Project Gutenberg | C | Has no official search service. Gutendex (`https://gutendex.com/books/?search=austen`) is a volunteer's server: host our own copy instead |
| Standard Ebooks | C | Feeds are partly for patrons |
| Library of Congress | C | Open JSON, browser use not confirmed, rights differ by item |
| PeerTube, Sepia Search | C | Thousands of separate hosts, uneven moderation |
| Trove, Europeana, Smithsonian | D | Each needs a key. Trove approves uses one by one: worth asking first, as the Australian national collection |
| Podcast Index | D | Signed with a secret, so needs a server. The best replacement if Apple says no |
| Jamendo, Musopen | D | Key or approval, and limits on commercial use |
| Free Music Archive | C | No public search service known |
| TMDB, JustWatch | D | TMDB: key and credit, with a deal for commercial use. JustWatch: partners only. Either would answer "where can I watch this?" |

## 6. Links only

All †. Check each quarter.

| Service | Where | Cost and ads |
|---|---|---|
| ABC iview, ABC listen | Australia | Free, no commercial ads. iview asks for an account |
| SBS On Demand, 7plus, 9Now, 10 | Australia | Free with ads, account needed |
| National Film and Sound Archive | Australia | Much free; some items may cost |
| Kanopy, Libby | Both | Free with a taking-part library, no ads |
| BorrowBox | Australia | Free with a library card |
| hoopla | Mainly United States | Free with a library card |
| PBS | United States | Free in part; sponsor messages |
| Tubi | United States | Free with ads |
| YouTube | Both | Ads and tracking. Do not embed |

Never place these inside a frame. No logos without permission. **Library cards are the fastest legal way to current films and books:** put "Join your library" first on that page.

## 7. Agreements to seek, in order

1. **Internet Archive:** written yes for playback inside a free public app.
2. **ABC and SBS:** permission to list programmes and open them directly; ABC radio streams.
3. **Public libraries,** with Kanopy, Libby and BorrowBox: one library card, one way in.
4. **National Library (Trove) and National Film and Sound Archive:** key, and approved films.
5. **Openverse and Apple:** confirm that our use is welcome.
6. **APRA AMCOS and PPCA** in Australia, for music that Civic Credits would pay for. Record labels need separate deals.

## 8. Never include

- Pirate streams, "free movie" sites, lists of TV channel links, or tools that download from YouTube or Spotify.
- All of the Archive, all of PeerTube, or unreviewed uploads.
- Borrowed or locked books shown as free.
- Ads, affiliate links, sponsored results or paid placement. Apple's page is built around affiliate links: do not add a partner code.
- Secret keys in the app: anyone can read them.

## 9. What a citizen would still miss

Current films and series, chart music, live sport, most new books, and most newspapers. No free interface provides these. They need licences paid for by someone: a library, a broadcaster, or later a Civic Credits agreement with rights holders. Podcasts and radio may still carry their makers' ads.
