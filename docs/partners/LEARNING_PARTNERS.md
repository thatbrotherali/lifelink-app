# Learning partners: research for LifeLink

Checked 26 December 2026. "Partner" here means a possible partner. Nobody has been contacted and nobody has agreed to anything.

## Summary
OpenLearn is the strongest source available today. It has everyday maths, English, money and work skills, and all nine
starter courses open. Its licence is non-commercial, but the Open University's own explanation includes companies working on
cost recovery, provided there is no profit from sales or advertising. Link to it now, and ask for written confirmation before
storing courses inside LifeLink.

For lessons stored inside LifeLink, start with the text of three eSafety Commissioner pages on scams, staying safer online and
video calls. The text is CC BY 4.0, which allows copying and adapting with credit. Images and videos are excluded.

Be Connected is a good match, but its lessons are offline until 9am on 4 January 2027. The Queensland Government pages turned out to be
lists of links, mostly to Be Connected, so they are a signpost and not a source of lessons.

For schools and universities, the realistic route is one organisation with its own Moodle site, connected by the LTI standard.
That needs the organisation's agreement and a small LifeLink server. See "Connecting to a school or university's own system".

Being free and ad-free helps, but it does not settle the non-commercial question for a company-run app. Providers define it differently:

| Provider | How it draws the line | Meaning for LifeLink |
|---|---|---|
| OpenLearn | Companies on cost recovery are included; profit from sales or ads is not | Promising; get it in writing |
| MIT OpenCourseWare | Looks at the use, not the user; no selling or profiting | Possible, but the level is too high |
| Khan Academy | Nothing meant to produce sales or profit; ads count as commercial | Link; embed only after review |
| OpenStax | Commercial use needs a request form | Link |
| LearnFree | "Not-for-profit educational purposes", undefined | Link only |
| Good Things Foundation topics in Be Connected | No commercial use and no editing | Link only |

If LifeLink later adds paid tiers, sponsorship or ads, every non-commercial item must be reviewed again.
This is research, not legal advice.

No course provider was confirmed to let outside apps connect to its accounts or progress. The prototype should use Link and Carry,
and try Connect in one agreed pilot.

## Use now, without permission (ranked)
1. **OpenLearn**: Link. Best for maths, English, money and work; reading needs no account.
2. **eSafety Commissioner**: Carry the text of the three seniors pages; Link for all media and for reporting abuse.
3. **African Storybook**: Carry. CC BY 4.0 stories in many languages, clearly marked as children's stories.
4. **Be Connected**: Link, with a notice that lessons are closed until 9am on 4 January 2027. Consider carrying eSafety-owned text after that.
5. **Khan Academy**: Link to its videos and exercises; choose and check specific courses first.
6. **Project Gutenberg**: Carry selected titles after an Australian copyright check; use the CSV catalogue.
7. **StoryWeaver**: Link; Carry single stories once a person has read each licence.
8. **Queensland Government digital learning**: Link, as a signpost. Many of its links depend on Be Connected reopening.

H5P is not a content source, but its format and MIT-licensed player suit LifeLink's own gap-filling lessons.
xAPI's record format can be used on the device now, without sending anything.

## Approach first (ranked)
The reasons for interest are our judgement, not statements by the organisations.

| # | Organisation | Ask for | Why it may interest them |
|---|---|---|---|
| 1 | The Open University (OpenLearn) | Written confirmation that a free, ad-free app run by a company counts as non-commercial; a machine-readable course list | New learners, with full credit and links back |
| 2 | eSafety Commissioner (with Be Connected) | Use of images and videos; a content export or change notices; who to ask about the Good Things Foundation topics | Reaches older and first-time users, the group Be Connected serves |
| 3 | One school, TAFE or university that runs its own Moodle | The small pilot described below: one short course, a few adult volunteers | A phone-friendly door to its own course, with the organisation in control |
| 4 | Learning Equality (Kolibri) | A supported way to open Kolibri lessons and return progress, and advice on channel licences | Same offline-first purpose; extends reach to phones |
| 5 | Saide (African Storybook) | Bulk download or feed with languages, levels and credits | More readers for its languages |
| 6 | Pratham Books (StoryWeaver) | API or catalogue feed, and licence data for each story | Wider use of openly licensed stories |
| 7 | Education Services Australia (Scootle) | Whether a company can hold an access agreement, and which ESA-owned CC BY items LifeLink may list | Adults and families finding Australian school material |
| 8 | LearnFree | Written permission to link deeply and carry chosen lessons, given its not-for-profit wording | Reaches adult beginners |

The Queensland Government has left this list because its pages hold no lessons to license. Kiwix can wait until large
offline packs are needed. Write to eSafety now if useful, but time any Be Connected request for after 4 January.

State the company's status plainly in every letter: POW Productions Pty Ltd is not a registered charity.

## Connecting to a school or university's own system
**Realistic route.** Moodle can [publish a course or activity](https://docs.moodle.org/en/Publish_as_LTI_tool) to another platform through LTI 1.3. LifeLink would be
the platform the member starts from; the school's Moodle would be the tool that opens. Moodle can create the learner's
account on first launch and send grades back. An Open edX site may offer something similar, but we did not confirm which LTI
version it supports.

The other route is Moodle's [web services](https://docs.moodle.org/en/Using_web_services), where an administrator allows chosen functions and people receive tokens. It
gives LifeLink more access than a pilot needs, and Moodle's own advice is cautious about turning on
[mobile services](https://docs.moodle.org/en/Mobile_web_services) for other apps. Use it only if LTI cannot do the job. LifeLink should never ask for a member's school password.

**Who must agree**
- The school or university: its learning technology team, plus whoever is responsible for privacy and security there.
- Its site administrator, who turns on publishing and registers LifeLink.
- The teacher or course owner, who chooses what is shared and confirms the content may be used this way.
- Each learner, who should see what is sent (such as a name or identifier) before the first launch.
- For anyone under 18, a separate process with parents and the school. Keep the prototype to adults.

Moodle HQ need not agree to an organisation connecting its own site, and its [trademark rules](https://moodle.com/trademarks/) allow software to be described as
integrating with Moodle. They do not allow "Moodle" in an app's name without permission. We found no rule that LifeLink must join
1EdTech or be certified, but confirm this and the specification licence before building. Prices were not published on the page read.

**What a static web app can and cannot do** (our engineering judgement, based on the published message flows)

| LifeLink with no server can | LifeLink needs a server to |
|---|---|
| Open a course page in the browser | Keep the private signing key that LTI requires |
| Store and show openly licensed lessons | Sign a launch and answer the school system's checks |
| Keep progress on the device | Receive grades or completion |
| Let a member mark a linked course as finished | Handle Deep Linking, where the course is chosen inside the school's system |
| Export progress to a file | Hold school access tokens safely, if web services are used |

A key placed in the web app could be copied by anyone. The server can be small, but it would handle learner identity, so it needs a security review,
a privacy notice and a named person responsible.

**Smallest pilot worth proposing**
1. One adult-education provider that already runs Moodle, one short existing course and 5 to 10 adult volunteers.
2. **Step A, no server:** LifeLink links to the course. The learner signs in on the provider's own page and marks it finished in LifeLink. This tests whether the idea helps.
3. **Step B, with a small server:** the provider publishes the same course by LTI 1.3 to a test copy of its site. Members open it from LifeLink without a second password. Use made-up learners first.
4. Leave grade return switched off until opening the course works and the provider agrees what is shared.
5. Finish with a yes or no: did more people start and complete the course, and was it worth the support effort?

Before writing to anyone, rehearse Step B against a Moodle test site that LifeLink controls. It needs no outside permission.

## Providers
The same facts are in `providers.json`. There, `noncommercial` or `noderivatives` set to `null` means unknown or different for
each item: the app must treat it as "do not carry until checked". "Confirmed: no" means the licence or basic terms could not be verified.


### Group A: Courses and materials

#### [OpenLearn (The Open University)](https://www.open.edu/openlearn/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: About 950 free courses, including everyday maths and English, digital skills, money and work skills. Adults; UK examples. Languages: English (others unconfirmed).
- Licence: [CC BY-NC-SA 4.0 for Open University-owned course content; third-party extracts cannot be altered or used alone](https://www.open.edu/openlearn/about-openlearn/frequently-asked-questions-on-openlearn).
- Interface: Per-course downloads: Word, PDF, Kindle, ePub; also HTML, RSS, OUXML, IMS Common Cartridge and Moodle (the last group offered as-is, unsupported). The site runs on Moodle ([docs](https://www.open.edu/openlearn/about-openlearn/frequently-asked-questions-on-openlearn)). Sign-in: Not to read; free account to enrol, track progress or get an activity record. Cost: Free.
- Needs permission: Carrying at scale without first settling the non-commercial question; any commercial use; any implied link with the university.
- Route: [Role mailbox openlearn@open.ac.uk](https://www.open.edu/openlearn/about-openlearn/frequently-asked-questions-on-openlearn).
- Fit, risk and status: Their explanation of non-commercial expressly includes companies working on cost recovery, but rules out profit from sales or advertising. That is encouraging for LifeLink, not a clearance. Republished copies need a canonical link to the original. Adaptations must carry the same licence. Live check: all nine starter courses open. Running on Moodle does not mean outside apps may connect to it.
- Sources: [1](https://www.open.edu/openlearn/about-openlearn/frequently-asked-questions-on-openlearn), [2](https://www.open.edu/openlearn/free-courses/full-catalogue)

#### [African Storybook (Saide)](https://www.africanstorybook.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Carry**.
- Offers: Illustrated children's stories for early reading, useful for parents and new readers. Languages: 262 languages listed on the site.
- Licence: [CC BY 4.0 (site footer)](https://creativecommons.org/licenses/by/4.0/).
- Interface: Download for offline reading or print; reader and maker apps; file formats and API not stated ([docs](https://www.africanstorybook.org/)). Sign-in: Not clearly stated; registration is described for publishing. Cost: Free.
- Needs permission: Name or logo use; bulk export if they object to load.
- Route: [Role mailbox africanstorybook@saide.org.za](https://www.africanstorybook.org/).
- Fit, risk and status: Strong language coverage. Written for children, so tell adult learners that plainly. Confirm licence and credits on each story.
- Sources: [1](https://www.africanstorybook.org/)

#### [StoryWeaver (Pratham Books)](https://storyweaver.org.in/en/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: Thousands of free children's storybooks. Languages: More than 380 (site title).
- Licence: [Creative Commons, varying by title; Room to Read titles stated as CC BY 4.0](https://storyweaver.org.in/v0/blog_posts/392-the-power-of-open-licensing).
- Interface: Unconfirmed: no API, OPDS feed or download terms could be verified. Sign-in: Unconfirmed. Cost: Free.
- Needs permission: Bulk access or an API; name and logo. Carry only after reading the licence on the individual story.
- Route: [No role mailbox confirmed; site has an about page and a partners page](https://storyweaver.org.in/our-partners).
- Fit, risk and status: Official blog confirms Creative Commons licensing; the terms page would not show its text. Treat as Link until read by a person.
- Sources: [1](https://storyweaver.org.in/v0/blog_posts/392-the-power-of-open-licensing), [2](https://storyweaver.org.in/en/terms_and_conditions)

#### [Khan Academy](https://www.khanacademy.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Videos and exercises (subject list not checked on an official page). Languages: Many; list unconfirmed.
- Licence: [CC BY-NC-SA for videos and exercises, plus Terms of Service and brand policy](https://support.khanacademy.org/hc/en-us/articles/202262954-Can-I-use-Khan-Academy-s-videos-name-materials-links-).
- Interface: Link; embedding subject to licence and terms. The main platform is not available for licensing. No public API confirmed ([docs](https://support.khanacademy.org/hc/en-us/articles/202262954-Can-I-use-Khan-Academy-s-videos-name-materials-links-)). Sign-in: Unconfirmed for viewing. Cost: Free.
- Needs permission: Any embedding in a paid or ad-supported service; name and logo; anything beyond the licence.
- Route: [Help Center request form](https://support.khanacademy.org/hc/en-us/requests/new).
- Fit, risk and status: Non-commercial here turns on use: nothing meant to generate sales or profit, and ads count as commercial. Embedding needs their set notice, shown before any login. Terms of Service text could not be read.
- Sources: [1](https://support.khanacademy.org/hc/en-us/articles/202262954-Can-I-use-Khan-Academy-s-videos-name-materials-links-), [2](https://www.khanacademy.org/about/tos)

#### [Project Gutenberg](https://www.gutenberg.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Carry**.
- Offers: Free ebooks, mostly older works. Languages: Several; list unconfirmed.
- Licence: [Mostly public domain in the United States; some titles in copyright; name is a registered trademark](https://www.gutenberg.org/policy/permission.html).
- Interface: Daily RSS and RDF metadata, weekly CSV, OPDS catalogue, plain-text archive, mirrors ([docs](https://www.gutenberg.org/ebooks/offline_catalogs.html)). Sign-in: None seen. Cost: Free.
- Needs permission: Commercial use of the Project Gutenberg name (royalties apply); titles still in copyright; access to the test OPDS2 feed.
- Route: [Contact page](https://www.gutenberg.org/about/contact_information.html).
- Fit, risk and status: XML OPDS feeds are due to end in 2027, so build on the CSV or RDF metadata. Public domain in the US is not automatically public domain in Australia: check each title. Use feeds, not page crawling.
- Sources: [1](https://www.gutenberg.org/policy/permission.html), [2](https://www.gutenberg.org/ebooks/offline_catalogs.html)

#### [Wikimedia projects (Wikipedia, Wikibooks, Wikiversity)](https://www.wikimedia.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: Encyclopaedia, textbooks and learning pages. Languages: Many; count unconfirmed.
- Licence: [CC BY-SA; the page read says 3.0, current version unconfirmed. Wikidata structured data CC0; media licensed file by file](https://www.mediawiki.org/wiki/API:Licensing).
- Interface: MediaWiki API, including a query for a wiki's general licence ([docs](https://www.mediawiki.org/wiki/API:Licensing)). Sign-in: Not established on the page read. Cost: Free.
- Needs permission: Logos and wordmarks; any impression of endorsement.
- Route: Not confirmed.
- Fit, risk and status: Technically simple to carry, but share-alike and credit rules apply and the Terms of Use could not be opened. Confirm the licence version, then Carry becomes reasonable. Anyone can edit, so pin reviewed versions.
- Sources: [1](https://www.mediawiki.org/wiki/API:Licensing)

#### [MIT OpenCourseWare](https://ocw.mit.edu/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: University-level course materials. Languages: English (others unconfirmed).
- Licence: [CC BY-NC-SA 4.0](https://ocw.mit.edu/pages/privacy-and-terms-of-use/).
- Interface: Web pages; downloads and API not checked. Sign-in: Not checked. Cost: Free.
- Needs permission: MIT names or logos (prior written consent); commercial use.
- Route: [Contact form](https://mitocw.zendesk.com/hc/en-us/requests/new).
- Fit, risk and status: The test is the use, not the user, so a company is not excluded in principle, but nobody may profit from or commercialise the material. University level: poor match for beginners.
- Sources: [1](https://ocw.mit.edu/pages/privacy-and-terms-of-use/)

#### [OpenStax (Rice University)](https://openstax.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Free textbooks (range not checked). Languages: Not checked.
- Licence: [CC BY-NC-SA 4.0 for all textbooks according to the help page; the licensing announcement describes limited exceptions](https://help.openstax.org/s/article/Licensing-information-of-OpenStax-textbooks).
- Interface: Free online version of each book; API and downloads not checked. Sign-in: Not checked. Cost: Free online.
- Needs permission: Any commercial use.
- Route: [Content Reuse Request Form](https://riceuniversity.tfaforms.net/52).
- Fit, risk and status: Changed: the library was a mix of CC BY and CC BY-NC-SA and is now moving to CC BY-NC-SA. Older descriptions of OpenStax as CC BY are out of date.
- Sources: [1](https://help.openstax.org/s/article/Licensing-information-of-OpenStax-textbooks), [2](https://openstax.org/license)

#### [LearnFree (address reached from GCFGlobal)](https://www.learnfree.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Describes itself as microlearning; course list could not be read. Languages: Unconfirmed.
- Licence: [Own terms, not an open licence: copying only for not-for-profit educational purposes, with credit and notices kept](https://www.learnfree.org/terms-conditions).
- Interface: Website only seen. Sign-in: Account needed for some features; under-18s need parental consent. Cost: Unconfirmed.
- Needs permission: Any copying, storing or embedding in LifeLink.
- Route: [Role mailbox info@learnfree.org](https://www.learnfree.org/contact).
- Fit, risk and status: The old GCFGlobal terms address now redirects here. The relationship between the two is not explained on the pages read. "Not-for-profit educational purposes" is undefined and LifeLink is run by a company, so do not carry. Their licence is revocable. Check their rules before any adaptation.
- Sources: [1](https://www.learnfree.org/terms-conditions), [2](https://www.learnfree.org/explore)

#### [freeCodeCamp](https://www.freecodecamp.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Self-paced coding curriculum and beta language certificates, including English for developers. Languages: Beta courses teach English, Spanish and Chinese; interface languages unconfirmed.
- Licence: [Software BSD-3-Clause; curriculum is freeCodeCamp copyright with no open licence stated](https://github.com/freeCodeCamp/freeCodeCamp).
- Interface: Website and public source repository ([docs](https://github.com/freeCodeCamp/freeCodeCamp)). Sign-in: Sign-in offered; whether required is unconfirmed. Cost: Free.
- Needs permission: Any copying of curriculum content.
- Route: [No partnership route confirmed](https://contribute.freecodecamp.org/).
- Fit, risk and status: Trap: the code is open but the lessons are not. Treat lessons as all rights reserved.
- Sources: [1](https://github.com/freeCodeCamp/freeCodeCamp)

#### [Open Textbook Library (University of Minnesota)](https://open.umn.edu/opentextbooks/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Catalogue of 1,932 open textbooks. Languages: Not checked.
- Licence: [Site content CC BY 4.0; every book has its own licence](https://creativecommons.org/licenses/by/4.0/).
- Interface: Website; no data feed confirmed. Sign-in: None seen. Cost: Free.
- Needs permission: Depends on each book.
- Route: [Postal address only confirmed](https://open.umn.edu/opentextbooks/).
- Fit, risk and status: Useful as a finder, mostly at college level. Never assume the site licence covers a book.
- Sources: [1](https://open.umn.edu/opentextbooks/)

#### [Learning Passport (UNICEF and Microsoft)](https://www.learningpassport.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: Online, mobile and offline learning platform for children, young people and teachers. Languages: Unconfirmed.
- Licence: Not stated on the page read.
- Interface: Unconfirmed. Sign-in: Unconfirmed. Cost: Unconfirmed.
- Needs permission: Everything beyond a link.
- Route: [Contact page on the site](https://www.learningpassport.org/).
- Fit, risk and status: Operating (2025 reports published). Who may join is not stated. A long-term conversation, not a prototype source.
- Sources: [1](https://www.learningpassport.org/)

#### [CK-12](https://www.ck12.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: School learning materials (description not confirmed). Languages: Unconfirmed.
- Licence: Unconfirmed: official terms page blocks automated reading.
- Interface: Unconfirmed. Sign-in: Unconfirmed. Cost: Unconfirmed.
- Needs permission: Assume everything beyond a link.
- Route: Unconfirmed.
- Fit, risk and status: A person needs to read the terms.
- Sources: [1](https://www.ck12info.org/terms-of-use)

#### [LibreTexts](https://libretexts.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Open textbooks and course texts. Languages: Not checked.
- Licence: [Varies by page: Creative Commons, public domain or GNU GPL, usually shown at the top](https://libretexts.org/terms-of-service).
- Interface: Website and downloads; no API terms found. Sign-in: Not checked. Cost: Not checked.
- Needs permission: LibreTexts names, logos and branding (express permission needed).
- Route: [Address hidden on the terms page](https://libretexts.org/terms-of-service).
- Fit, risk and status: Read the licence on each page before carrying it. Mainly a source for later study, not first-time learners (our judgement).
- Sources: [1](https://libretexts.org/terms-of-service)

#### [Saylor (site now says Saylor University)](https://www.saylor.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: Free self-paced courses, some described as earning credit. Languages: Not checked.
- Licence: Unconfirmed: two official pages returned only their titles.
- Interface: Not confirmed. Sign-in: Not confirmed. Cost: Courses described as free.
- Needs permission: Assume everything beyond a link.
- Route: Unconfirmed.
- Fit, risk and status: The name change from Saylor Academy appears on its own page. A person should read the licensing page.
- Sources: [1](https://saylor.org/open), [2](https://www.saylor.org/open/licensinginformation/)

#### [OER Commons](https://oercommons.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: Catalogue of open educational resources (not confirmed on an official page). Languages: Not checked.
- Licence: Unconfirmed: the terms page did not open.
- Interface: Not confirmed. Sign-in: Not confirmed. Cost: Not confirmed.
- Needs permission: Assume everything beyond a link.
- Route: Unconfirmed.
- Fit, risk and status: Could help find material later. Licences would need checking item by item.
- Sources: [1](https://oercommons.org/terms)

#### [Global Digital Library](https://digitallibrary.io/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: Digital reading library. Languages: Site has a language menu; list not confirmed.
- Licence: [Creative Commons; which licence was not shown](https://digitallibrary.io/).
- Interface: A developer page exists but was not read; no OPDS feed or API confirmed. Sign-in: Not confirmed. Cost: Not confirmed.
- Needs permission: Assume bulk access; check each book.
- Route: [No contact address confirmed](https://digitallibrary.io/).
- Fit, risk and status: Site responds, but its upkeep is unknown. Worth reading its developer page before building any book feed.
- Sources: [1](https://digitallibrary.io/)

#### [TESSA (Teacher Education in Sub-Saharan Africa)](https://www.tessafrica.net/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: Free resources for teachers and teacher educators. Languages: Four languages, with several country versions.
- Licence: Described as open educational resources; exact licence not shown.
- Interface: Whole-library download offered; format not checked ([docs](https://www.tessafrica.net/)). Sign-in: None seen. Cost: Free.
- Needs permission: Carrying, until the licence is read.
- Route: Unconfirmed.
- Fit, risk and status: For teachers, not beginners. Useful if LifeLink later supports community teachers.
- Sources: [1](https://www.tessafrica.net/)


### Group B: Platforms and formats

#### [Kolibri (Learning Equality)](https://learningequality.org/kolibri/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Offline-first learning platform plus a content library, for schools and low-connectivity settings. Languages: Library in more than 173 languages.
- Licence: [Software MIT; each content channel has its own licence](https://github.com/learningequality/kolibri).
- Interface: Self-hosted server that devices reach over a local network; channel import through Kolibri Studio. No LTI, single sign-on or public integration API confirmed ([docs](https://kolibri-dev.readthedocs.io/)). Sign-in: Learner, coach and admin accounts. Cost: Free.
- Needs permission: Nothing to run the software; guidance needed for a supported connection, and channel licences for content.
- Route: [Contact form on the website](https://learningequality.org/kolibri/).
- Fit, risk and status: Best platform match on purpose. LifeLink could host its own server without an agreement, but nothing confirms that a web app can plug straight in. Android app release described as limited on one official page.
- Sources: [1](https://learningequality.org/kolibri/), [2](https://learningequality.org/community_faq/), [3](https://github.com/learningequality/kolibri)

#### [Kiwix](https://kiwix.org/en/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Offline copies of Wikipedia and other free learning sites, with readers, server and branded apps. Languages: More than 100.
- Licence: [Software open source, licence not named on page read; website CC BY-SA 4.0; each content pack has its own licence](https://kiwix.org/en/).
- Interface: Downloadable packs and catalogue; catalogue refuses automated reading by our tool, so details unconfirmed ([docs](https://kiwix.org/en/)). Sign-in: None seen. Cost: Free tools; custom services priced on request.
- Needs permission: Custom or branded work; name use.
- Route: [Role mailbox hello@kiwix.org](https://kiwix.org/en/).
- Fit, risk and status: Strong later option for large offline packs. Check software licence obligations and pack sizes on low-cost phones first.
- Sources: [1](https://kiwix.org/en/)

#### [H5P](https://h5p.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Carry**.
- Offers: Interactive exercise format and players: a tool, not a course library. Languages: Not checked.
- Licence: [Mostly MIT; the PHP library includes a GPL part; h5p.org content CC BY 4.0 unless stated](https://h5p.org/licensing).
- Interface: Open content format and open-source player ([docs](https://h5p.org/licensing)). Sign-in: Not needed to use the code. Cost: Free code; paid hosting at H5P.com.
- Needs permission: H5P name as a trademark beyond plain description.
- Route: [No contact route confirmed; site only](https://h5p.org/licensing).
- Fit, risk and status: Could power LifeLink gap-filling lessons. Avoid the GPL PHP part unless its terms are accepted. Each third-party exercise has its own licence.
- Sources: [1](https://h5p.org/licensing)

#### [Moodle (including MoodleNet)](https://moodle.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Learning system that schools and universities run for themselves. Be Connected and OpenLearn run on it. Languages: Not checked.
- Licence: Open source; exact software licence not confirmed on the pages read.
- Interface: Web services with per-user tokens and a separate mobile service; can also publish a course or activity to another platform by LTI 1.3 ([docs](https://docs.moodle.org/en/Publish_as_LTI_tool)). Sign-in: Account on each organisation's own site; LTI can create one automatically. Cost: Software cost not checked; each organisation meets its own costs.
- Needs permission: Every connection needs that site's administrator. "Moodle" in an app name, company name or domain needs written permission; saying an app integrates with Moodle does not.
- Route: [Trademark questions: role mailbox trademarks@moodle.com](https://moodle.com/trademarks/).
- Fit, risk and status: Best school-system match. Moodle's guidance is to turn on mobile services only for its official app or where another app expressly needs them, so LTI is the easier request. The hosted MoodleNet service ended on 20 April 2026: do not build on it.
- Sources: [1](https://docs.moodle.org/en/Publish_as_LTI_tool), [2](https://docs.moodle.org/en/Using_web_services), [3](https://docs.moodle.org/en/Mobile_web_services), [4](https://docs.moodle.org/en/MoodleNet), [5](https://moodle.com/trademarks/)

#### [Open edX](https://openedx.org/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Learning platform used by universities and other organisations, stewarded by the nonprofit Axim Collaborative. Languages: Not checked.
- Licence: [AGPL-3.0 for the main platform code unless noted; courses belong to whoever runs each site](https://github.com/openedx/edx-platform).
- Interface: Extension points and APIs are described; the code includes an LTI provider feature. LTI version not confirmed ([docs](https://github.com/openedx/edx-platform)). Sign-in: Account on each organisation's site. Cost: No licence fee; hosting and support cost extra.
- Needs permission: Every connection needs the organisation running the site; edX and Open edX are registered trademarks.
- Route: [Contact page](https://openedx.org/connect/).
- Fit, risk and status: Do not run our own copy for the prototype: heavy to host, and AGPL adds source-sharing duties for modified network services. Consider only if a chosen partner already uses it.
- Sources: [1](https://openedx.org/), [2](https://github.com/openedx/edx-platform)

#### [LTI 1.3, LTI Advantage and Deep Linking (1EdTech)](https://www.imsglobal.org/spec/lti/v1p3/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Standard way for a learning platform to open an outside tool securely. Deep Linking lets someone choose the exact lesson to add. Languages: Not applicable.
- Licence: [Specification use is governed by a 1EdTech licence, not read in full](https://www.imsglobal.org/spec/lti/v1p3/).
- Interface: Signed web messages between a platform and a tool; keys and identifiers are set up in advance ([docs](https://www.imsglobal.org/spec/lti-dl/v2p0)). Sign-in: The platform vouches for the learner. Cost: Membership prices not shown on the page read; certification is included with membership.
- Needs permission: Each school, university or provider must register the connection; the certification logo needs membership and a passed test.
- Route: [1EdTech membership page](https://www.1edtech.org/about/membership/alliance/lti).
- Fit, risk and status: We found no statement that certification is required to connect, only that it proves conformance. Confirm that, and the specification licence, before building. LifeLink would act as the platform when opening a school's course.
- Sources: [1](https://www.imsglobal.org/spec/lti/v1p3/), [2](https://www.imsglobal.org/spec/lti-dl/v2p0), [3](https://www.1edtech.org/about/membership/alliance/lti)

#### [xAPI (Experience API)](https://github.com/adlnet/xAPI-Spec)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Standard format for learning activity records. Languages: Not applicable.
- Licence: [Apache-2.0 for the published 1.0.3 specification repository](https://github.com/adlnet/xAPI-Spec).
- Interface: Data format and service interface; version 2.0 is current ([docs](https://github.com/adlnet/xAPI-Spec)). Sign-in: Not applicable. Cost: No fee seen.
- Needs permission: Sending records to any organisation needs its agreement and the member's choice.
- Route: None needed to use the format.
- Fit, risk and status: LifeLink may store progress on the device in this shape now, with no agreement. That is an internal use, not a connection. Learning records are personal, so nothing should be sent by default.
- Sources: [1](https://github.com/adlnet/xAPI-Spec)


### Group C: Australian public bodies and universities

#### [Queensland Government digital learning resources](https://www.qld.gov.au/community/digital-learning-and-support/learning-resources/using-email)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Beginner pages that point to lessons elsewhere, mostly on Be Connected: phones, internet, safety, banking, health and government services. Queensland examples. Languages: English (others unconfirmed).
- Licence: [CC BY 4.0 (stated in page metadata on the page opened; sibling pages not individually checked)](https://creativecommons.org/licenses/by/4.0/).
- Interface: Web pages only; no API, feed or download package seen. Sign-in: None seen. Cost: Free.
- Needs permission: Government crest or logos; any third-party images or video; any suggestion of endorsement.
- Route: [General Queensland Government contact form](https://www.qld.gov.au/contact-us).
- Fit, risk and status: Live check: these are directories of links, not lessons, so copying them gains nothing. Many onward links will fail until Be Connected reopens at 9am on 4 January 2027. Licence confirmed on the Emails page only.
- Sources: [1](https://www.qld.gov.au/community/digital-learning-and-support/learning-resources/using-email)

#### [Be Connected (eSafety Commissioner)](https://beconnected.esafety.gov.au/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Large library of step-by-step digital skills topics written for older Australians: devices, email, banking, myGov, scams. Languages: English (others unconfirmed).
- Licence: [CC BY 4.0 for eSafety-owned content; Good Things Foundation topics are excluded (whole copies only, no editing, no commercial use)](https://beconnected.esafety.gov.au/privacy-foi-legal).
- Interface: Web pages and a sitemap, on a Moodle site; no public API or export seen ([docs](https://beconnected.esafety.gov.au/sitemap)). Sign-in: Unconfirmed. Cost: Free.
- Needs permission: Images, logos and third-party material; editing or commercial use of the three Good Things Foundation topics (Getting to know your device, Getting started online, More online skills).
- Route: [Contact page on the site (linked from the legal page); eSafety role mailbox enquiries@esafety.gov.au is listed on the main eSafety site for licensing excluded content](https://www.esafety.gov.au/about-us/corporate-documents/disclaimer-copyright).
- Fit, risk and status: Live check: lesson pages are offline until 9am on 4 January 2027 (announced holiday security shutdown), so show that notice beside every link. Afterwards, eSafety-owned text could be carried under CC BY 4.0. The noncommercial and noderivatives flags describe the main licence; set both to true for the Good Things Foundation topics. Required credit: Commonwealth of Australia copyright.
- Sources: [1](https://beconnected.esafety.gov.au/privacy-foi-legal), [2](https://beconnected.esafety.gov.au/sitemap), [3](https://beconnected.esafety.gov.au/topic-library)

#### [eSafety Commissioner](https://www.esafety.gov.au/seniors)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Carry**.
- Offers: Online safety advice, including plain pages for seniors on scams, staying safer and video calls. Languages: English (others unconfirmed).
- Licence: [CC BY 4.0 unless stated otherwise, with a long list of exclusions](https://www.esafety.gov.au/about-us/corporate-documents/disclaimer-copyright).
- Interface: Web pages only seen; no API confirmed. Sign-in: Unconfirmed. Cost: Free.
- Needs permission: All videos, images and songs; logo and Coat of Arms; the eSafety Guide; Hector's World; The Lost Summer; "who we are" pages.
- Route: [Role mailbox enquiries@esafety.gov.au (named for licensing excluded content)](https://www.esafety.gov.au/about-us/corporate-documents/disclaimer-copyright).
- Fit, risk and status: Best Carry candidate: live, short and CC BY 4.0 for text. Leave out all media. Reports of abuse must always go to the live site, never to a stored copy. Safety advice dates quickly, so show the date copied and recheck often.
- Sources: [1](https://www.esafety.gov.au/about-us/corporate-documents/disclaimer-copyright), [2](https://www.esafety.gov.au/seniors/online-scams)

#### [CAUL OER Collective](https://oercollective.caul.edu.au/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: Open textbook publishing programme for Australasian university libraries. Languages: English.
- Licence: Unconfirmed; expected to vary by book.
- Interface: Unconfirmed. Sign-in: Unconfirmed. Cost: Unconfirmed.
- Needs permission: Depends on each book.
- Route: [No contact route confirmed](https://oercollective.caul.edu.au/).
- Fit, risk and status: The site carries a transition FAQ, so the programme is changing. Wait for that to settle.
- Sources: [1](https://oercollective.caul.edu.au/)

#### [Open Universities Australia](https://www.open.edu.au/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: Marketplace for university study. Languages: English.
- Licence: Unconfirmed; no open licence seen.
- Interface: None seen; course material sits in each university's own system. Sign-in: Through each university. Cost: Short courses are paid; some can be deferred with a HELP loan.
- Needs permission: Everything beyond a link.
- Route: [Contact page](https://www.open.edu.au/contact-us).
- Fit, risk and status: No free courses on the page read, contrary to expectation. Sending members in poverty to courses with loans is a real harm risk: leave out of the prototype.
- Sources: [1](https://www.open.edu.au/study-online/short-courses)

#### [ABC Education](https://www.abc.net.au/education)
Checked 26 Dec 2026. Key terms confirmed on an official page: **no**. Level now: **Link**.
- Offers: School learning videos and activities (description not confirmed). Languages: English.
- Licence: Unconfirmed: official page did not open.
- Interface: Unconfirmed. Sign-in: Unconfirmed. Cost: Unconfirmed.
- Needs permission: Assume everything beyond a link.
- Route: Unconfirmed.
- Fit, risk and status: A person needs to check status and terms.
- Sources: [1](https://www.abc.net.au/education/about)

#### [Scootle (Education Services Australia)](https://www.scootle.edu.au/)
Checked 26 Dec 2026. Key terms confirmed on an official page: **yes**. Level now: **Link**.
- Offers: More than 20,000 digital items matched to the Australian Curriculum. Languages: English (others unconfirmed).
- Licence: [ESA-owned content is CC BY 4.0 unless another Creative Commons licence is shown; third-party items are restricted; site use is non-commercial and educational](https://scootle.edu.au/ec/p/conditions).
- Interface: Website; no public API confirmed. Sign-in: For authorised school teachers and students, and organisations with an access agreement; a guest guide exists but was not read. Cost: Not confirmed.
- Needs permission: Access for LifeLink members, ESA name or logo, and all restricted third-party items.
- Route: [ESA contact page is referred to; no address confirmed](https://www.scootle.edu.au/ec/contact_us).
- Fit, risk and status: Not a public library for our members. The examples of organisations with agreements are not-for-profit, government, cultural and professional bodies, so a company may not qualify. Flags are null because licences vary by item.
- Sources: [1](https://scootle.edu.au/ec/p/conditions), [2](https://www.scootle.edu.au/ec/p/home)

## Disagreements between sources
- **OpenStax**: the help page says every textbook is CC BY-NC-SA. The licensing announcement says the move covers new and updated titles, with limited exceptions. Check the licence shown in the exact book.
- **OpenLearn**: the page shows openlearn@open.ac.uk for copyright complaints, but the link behind it uses a different role address. The general address is used here.
- **Be Connected**: mostly CC BY 4.0, but the notice also reserves other rights and removes three whole topics.
- **Wikimedia**: the API page says CC BY-SA 3.0. It may be out of date; the Terms of Use would not open.
- **Queensland Government**: first rated Carry from its licence. A live check showed directories of links, so it is now Link.
- **Scootle**: ESA-owned content is CC BY 4.0, yet use of the site is limited to authorised, non-commercial educational users.
- **Kolibri**: one page offers the Android app generally; another describes a limited first release.

## Not confirmed
- Pages were read through a tool that summarises them, sometimes from stored copies up to two months old and in a few cases of unknown date. A person should read the live licence page before anything is carried.
- Terms for CK-12, ABC Education, StoryWeaver, Learning Passport, CAUL, Saylor, OER Commons, Global Digital Library and TESSA; Khan Academy's full Terms of Service.
- Whether any course provider listed accepts outside connections by LTI, xAPI, single sign-on or progress sharing. Moodle and Open edX have the features, but each site decides.
- The 1EdTech specification licence in full, membership prices, and whether certification is ever a condition of connecting.
- Whether a Moodle site's web services accept requests straight from a web app in the browser.
- Whether providers' servers allow a web app to fetch their files directly. If not, items must be bundled at build time or passed through a LifeLink server.
- Languages other than English for the Australian government sources.
- Framing and embedding rules. Most pages were silent, so open partner sites in the browser, not inside a frame.

## Not checked
The OPDS, Common Cartridge and SCORM specifications, and TAFE Queensland. Queensland Fee-Free TAFE pages appeared in search
results but were not opened. No conclusion should be drawn from their absence.
