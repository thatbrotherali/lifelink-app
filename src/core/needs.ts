/**
 * What someone needs, read from their own words, on this device and without an AI. "lost my flat" is housing.
 * It only decides what is shown first. It never decides who may have help, and nothing about it is kept.
 */
export const NEEDS = ['housing', 'food', 'money', 'safety', 'health', 'legal', 'work', 'family', 'documents', 'disability', 'older', 'migration', 'disaster', 'complaint', 'tax', 'vote', 'learning', 'business', 'death'] as const;
export type Need = (typeof NEEDS)[number];
/** Shown first under Get help, and when nothing else fits. */
export const FIRST_NEEDS: readonly Need[] = ['housing', 'food', 'money', 'safety', 'health', 'legal'];

/** Lower case, no accents, and one spelling for "can not", "can’t" and "cant". */
export const plainText = (s: string): string => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’‘`]/g, "'")
  .replace(/\bi'd\b/g, 'i would').replace(/'/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  .replace(/\b(can ?not|unable to|not able to)\b/g, 'cant').replace(/\b(do|does|did|have|has|is|was|will|would) not\b/g, (_, v: string) => (v === 'will' ? 'wont' : `${v}nt`)).replace(/\bi am\b/g, 'im').replace(/\bi have\b/g, 'ive');

const KIN = '(?:mum|mom|mam|mother|dad|father|parents?|gran|granny|grandma|grandmother|grandad|grandpa|grandfather|nan|nana|son|daughter|child|baby|brother|sister|husband|wife|partner|aunt|auntie|uncle|cousin|friend|neighbour|neighbor)';
const WHO = `(?:he|she|they|${KIN}|boyfriend|girlfriend|ex|stepdad|stepfather|stepmum|man|guy|someone|somebody|people|carer|family|boss|landlord)`;
const ME = '(?:me|us|my (?:kids?|children|child|son|daughter|baby|mum|mom|mother|sister|brother)|the (?:kids|children|baby))';
const HOME = '(?:flat|home|house|room|apartment|place|tenancy|accommodation|lodgings|bedsit|unit)';
const CARD = '(?:papers|passport|id|ids|identity|documents|birth certificate|certificate|licen[cs]e|id card|identity card)';

/**
 * For each need, first what people say when it is about them, then single words that only point that way. The words count for
 * nothing in a sentence about music, news or learning: "a film about homeless people" is not a call for help.
 */
const SAID: Record<Need, [said: string[], words: string]> = {
  housing: [[
    `lost (?:\\w+ ){1,3}${HOME}\\b`, '(?:my|our|the) roof', '(?:hostel|shelter) (?:\\w+ )?full',
    `lost (?:my |our |the |a )?${HOME}`, `los(?:e|ing) (?:my|our) ${HOME}`, '(?:kick|throw|threw|chuck|turf|put)\\w* (?:me |us )?out(?: on| of|$)', '(?:kick|throw|chuck)\\w* (?:me |us )out', 'evict\\w*',
    '(?:nowhere|somewhere|no place|a place|anywhere|safe place) (?:\\w+ ){0,3}(?:sleep|stay|live|go)\\b', '(?:im|were|we are|be|become|been|made|being) homeless', '(?:sleep|live|stay|sleeping|living|staying|slept) (?:\\w+ )?(?:in|on|at) (?:\\w+ )?(?:streets?|car|van|park|sofa|couch|tent|station|floor)',
    'sleep(?:ing)? rough', 'sofa surf\\w*', '(?:on|onto) the streets?$', '(?:cant|behind|no money|struggl\\w+|late|missed|owe) (?:\\w+ ){0,4}(?:rent|mortgage)', 'rent (?:\\w+ ){0,3}(?:too high|gone up|going up|increase|arrears|afford)',
    '(?:notice|letter) (?:\\w+ ){0,8}(?:leave|quit|move out|landlord|get out)', '(?:days?|weeks?|months?) to (?:leave|move out|get out)', '(?:need|find|looking for|want) (?:\\w+ ){0,3}(?:room|flat|apartment|hostel|shelter|place to live|housing)', 'landlord',
    'leave (?:my|our|the) (?:home|flat|house)', '(?:sleep|stay) tonight', 'no (?:home|house|roof)', '(?:mould|mold|damp|no heating|no hot water|leak\\w*) (?:\\w+ ){0,4}(?:flat|home|house|landlord|room)',
    '(?:chuck|kick|throw|threw|put|force)\\w* (?:\\w+ ){0,3}(?:pavement|sidewalk|kerb)', '(?:lease|tenancy|contract) (?:\\w+ ){0,3}(?:ends?|ending|ended|is up|runs out|expires?)', '(?:wants?|told|asked|asking|making|needs?) (?:me|us) (?:\\w+ ){0,2}(?:gone|out|to go|to leave|to move)\\b', '(?:mould|mold|damp|rats|mice|cockroaches|bed ?bugs|leak\\w*|broken (?:heating|boiler|window|roof)|no (?:heating|hot water|running water))', '(?:staying|living|sleeping|crashing|stay) (?:\\w+ ){0,3}(?:friends?|mates?|floor|sofas?|couch)', '(?:wait|waiting) (?:\\w+ ){0,3}(?:council|social|public) hous\\w+', '(?:social|council|public|cheap|affordable|emergency|temporary) (?:housing|accommodation|flat|home|rent)', 'overcrowded', '(?:taking|take|took|losing|lose|repossess\\w*) (?:\\w+ )?(?:my|our) (?:house|home|flat)', 'deposit back',
  ], 'rent|homeless|homelessness|tenant|tenants|tenancy|housing|eviction|mortgage|hostel|accommodation|shelter|lease'],
  food: [[
    '(?:no|any|need|without|out of|afford|buy|get|money for|not enough|free|little|some) (?:\\w+ )?(?:food|groceries|meals?)\\b', '(?:nothing|something|anything) (?:\\w+ )?to eat', '(?:im|were|are|so|go|going|kids|very|always) (?:\\w+ )?(?:hungry|starving)', 'food banks?', 'soup kitchen',
    `feed (?:${ME}|myself|ourselves|my family|the family|our \\w+)`, '(?:cupboards?|fridge|pantry) (?:\\w+ ){0,3}(?:empty|bare)', 'empty (?:cupboards?|fridge)', 'skip\\w* meals?', '(?:havent|not|hasnt) (?:\\w+ )?eaten', 'eat (?:today|tonight|tomorrow)', 'cant (?:afford to )?eat',
    '(?:proper|decent|hot|warm|last|next) meal', '(?:give|giving|hand|handing) (?:\\w+ )?out (?:\\w+ )?(?:food|groceries|meals)', '(?:food|meal) (?:parcels?|vouchers?|stamps?|boxe?s?|pantry)', 'havent had (?:\\w+ ){0,3}(?:food|dinner|breakfast|lunch|meal)', 'baby formula', 'go without (?:food|eating|dinner)',
  ], 'food|hungry|hunger|starving|groceries|meal|meals'],
  money: [[
    '(?:centrelink|centerlink|centralink|job ?seeker|jobcentre|job centre|the dole|universal credit|newstart|sassa|social security|food stamps)', '(?:what|all|everything|money) (?:i|we) owe', '(?:stopped|cut|cancelled|suspended|sanctioned) (?:\\w+ )?(?:my|our) (?:payments?|money|benefits?|allowance|pension)', 'drowning in',
    '(?:im|were|we are|totally|flat|completely|so) (?:\\w+ )?(?:broke|skint)', 'bankrupt\\w*', '(?:im|get|got|out|deep|lots?|were|big) (?:\\w+ )?(?:in |of )debt', '(?:my|our) debts?', 'debt collectors?', 'bailiffs?', 'loan sharks?', 'owe (?:\\w+ ){0,3}(?:money|bank|lot|thousands|company)',
    '(?:pay|paying|behind|owe|cant|letters?|afford) (?:\\w+ ){0,5}(?:bills?|loans?|credit card|debts?|electricity|power|gas|water|heating)', '(?:cut|turn|shut|switch)\\w* (?:\\w+ ){0,3}off (?:\\w+ ){0,2}(?:electric\\w*|power|gas|water|heating)', '(?:electric\\w*|power|gas|water|heating) (?:\\w+ ){0,3}(?:cut|turned|shut|switched) off',
    '(?:run|ran|running) out of money', '(?:until|till|before) (?:pay ?day|i get paid)', 'ends meet', 'cost of living', 'benefits? (?:\\w+ ){0,3}(?:stopped|cut|claim|late|refused|delayed)', '(?:claim|apply|get|stopped|cut|lost|losing) (?:\\w+ ){0,3}(?:benefits?|welfare|allowance)', 'money (?:problems?|worries|troubles?|is tight|help)', 'live on nothing', 'help with money', 'need money', 'poverty',
    '(?:card|payment) (?:\\w+ )?(?:declined|refused|rejected|bounced)', '(?:nothing|no cash|not a penny|not a cent|little|10|5|20) (?:\\w+ )?left (?:\\w+ ){0,3}(?:week|month|account|bank|payday)', '(?:government|state|council) (?:\\w+ ){0,2}(?:money|help|support|payments?)', 'help from the (?:government|state|council)', '(?:red|final|reminder|overdue|demand|collection) (?:letters?|notices?|bills?|demands?)', '(?:overdraft|overdrawn|payday loan|credit card)', '(?:cant|dont) (?:\\w+ )?(?:make it|get by|survive|manage) (?:\\w+ ){0,3}(?:week|month|money|wage|pay|this)', '(?:struggling|struggle) (?:with )?(?:money|financially|to get by|to survive)', '(?:low|no|lost my) income', '(?:income|cash) (?:support|help|assistance)', 'in arrears', 'need (?:some )?cash',
  ], 'debt|debts|bills|benefits|welfare|skint|broke|money|allowance|loan'],
  safety: [[
    `(?:he|she|they|dad|father|mum|mom|mother|husband|wife|partner|boyfriend|girlfriend|ex|stepdad|stepmum|brother|uncle) (?:\\w+ ){0,2}(?:broke|smashed|burn(?:t|ed)|twisted) my`, `${WHO} (?:\\w+ ){0,2}(?:controls?|controlling|hides?|keeps?) (?:\\w+ ){0,3}(?:money|bank card|bank account|wages)\\b`, '(?:throws|threw|throwing) (?:\\w+ ){1,3}at (?:me|us)',     `${WHO} (?:\\w+ ){0,3}(?:hit|hits|hitting|beat|beats|beating|hurt|hurts|hurting|punch\\w*|slap\\w*|kick|kicks|kicked|kicking|chok\\w*|strangl\\w*|push|pushes|pushed|pushing|shov\\w*|threw|throws|threaten\\w*|attack\\w*|grab\\w*|abus\\w*|rape[ds]?|touch(?:es|ed|ing)|stalk\\w*|follow(?:s|ing|ed)|control(?:s|ling)?|scares?|scaring|kill|locks?|locked) ${ME}\\b(?! (?:out|at |in (?:a|the) game|on (?:insta|face|twit)))`,
    `(?:been|being|was|got|get) (?:hit|beaten|hurt|abused|raped|assaulted|attacked|stalked|threatened|bullied)`, '(?:scared|afraid|frightened|terrified) (?:\\w+ ){0,2}(?:of (?:my|him|her|them|someone|the man|what (?:he|she|they))|to go (?:back )?home|at home|for my life|he|she|they)',
    '(?:feel|im|am|are|were) (?:\\w+ )?(?:unsafe|not safe|in danger)', '(?:dont|not|never) (?:\\w+ )?(?:feel|feeling|be) safe', '(?:not|isnt) safe (?:\\w+ )?(?:home|here|house)', '(?:domestic|family|sexual) (?:violence|abuse|assault)', `${WHO} (?:\\w+ ){0,2}(?:violent|abusive|aggressive|dangerous)`, 'abusive (?:relationship|partner|husband|home|marriage)', 'violent (?:relationship|partner|husband|home|marriage)',
    'forced (?:\\w+ )?(?:marriage|to marry|marry)', '(?:wont|doesnt|never|dont) let me (?:leave|go|see (?!my (?:\\w+ )?(?:kids?|children|child|son|daughter|girl|boy|baby))|have|work|use|out|talk)', 'takes? (?:all )?my (?:money|phone|passport)', '(?:leave|escape|get away from) (?:my |him|her|an? )(?:husband|wife|partner|boyfriend|girlfriend|abus\\w+|violent)?', '(?:protection|restraining) order', '(?:someone|man|he|ex) (?:\\w+ ){0,2}(?:is |keeps )?(?:following|stalking|watching) me', 'womens? refuge',
    '(?:he|she|they|dad|mum|mom|father|mother|husband|wife|partner|boyfriend|girlfriend|ex|brother|stepdad|son|uncle) (?:\\w+ ){0,5}(?:smash\\w*|breaks? things|broke the door|throws things|loses (?:it|his temper|her temper)|goes mad|screams?|screaming|shouts?|shouting|explodes?)', 'hands? (?:a?round|on|over) my (?:neck|throat|mouth)', '(?:pulled|pulls|pulling|dragged|drags) (?:my hair|me)', '(?:check|checks|checking|goes through|tracks|tracking|reads?) (?:all )?my (?:phone|messages|texts|location|emails)', '(?:held|holds|pulled|has|got|with) (?:\\w+ ){0,2}(?:knife|gun) (?:\\w+ )?(?:on me|to my|at me|against)', '(?:need|want|trying|how do i) (?:\\w+ ){0,3}(?:leave|escape|get out|get away) (?:\\w+ ){0,3}(?:relationship|marriage|him|her|husband|wife|partner)', '(?:doesnt|dont|wont) take no', '(?:made|makes|making|forced|forces|force|forcing) me (?:\\w+ ){0,2}(?:sex|do things|sleep with)', '(?:honou?r|gang) violence', '(?:hurt|hurting|hits?|beaten|abusing) (?:a|the|his|her|their) (?:kid|kids|child|children|wife|girlfriend|baby)', 'black eye', 'bruises?',
  ], 'violence|abuse|abused|unsafe|refuge|rape|raped|assault|assaulted|stalker|stalking|trafficking|bullied|bullying'],
  health: [[
    '(?:rotten|broken|loose|wisdom|sore|bad) (?:tooth|teeth|gums)', 'too many (?:tablets|pills|painkillers)', 'miss (?:talking|people|company|having)',
    '(?:need|see|find|get|want|afford|a|for|no) (?:\\w+ )?(?:doctors?|dentists?|nurse|midwife|gp|hospital|clinic|medicines?|medication|prescription|therapist|counsell?or)', '(?:tooth|teeth|toothache|stomach|chest|back|head|leg|arm|foot|throat|ear) (?:\\w+ ){0,3}(?:hurts?|hurting|pain|ache|aches|aching|killing|bleeding|infected|swollen)', '(?:toothache|chest pains?|panic attacks?)',
    '(?:im|feel|feeling|been|is|are|were|so|very|really|got|getting) (?:\\w+ )?(?:ill|sick|unwell|poorly|injured|depressed|lonely|suicidal|hopeless|worthless|empty inside)\\b(?! of)', '(?:fever|temperature|vomiting|throwing up|rash|bleeding|infection|cancer|diabetes|asthma)', '(?:in|terrible|bad|awful|lot of|so much|severe) pain', 'suicid\\w*', '(?:kill|hurt|harm|harming|cut|cutting) myself', 'want to die', '(?:end|ending) (?:my life|it all)', 'dont want to (?:live|be here)',
    '(?:nobody|no one|someone|somebody|anyone|noone) (?:\\w+ )?to talk to', '(?:nobody|no one|no friends) (?:\\w+ ){0,3}(?:cares?|understands?|left)', 'have no friends', '(?:im|feel|feeling|so|all|always) (?:\\w+ )?alone', 'mental health', 'nervous breakdown', '(?:addicted|addiction|overdose|withdrawal)', '(?:stop|too much|quit) (?:drinking|drink|alcohol|drugs|gambling|using)', '(?:run|ran|running) out of (?:\\w+ )?(?:medicine|medication|tablets|insulin|pills)', 'broke (?:my|his|her) (?:arm|leg|wrist|ankle|foot|hand|hip)', 'cant (?:cope|go on)',
    '(?:cough\\w*|vomit\\w*|spitting|throwing up|peeing|pass\\w*) (?:\\w+ )?blood', '(?:pointless|no point|numb inside|cant get out of bed|stay in bed|dont see the point|no hope|given up|hate myself|hate my life|cry(?:ing)? (?:every|all))', '(?:drink|drinking|drunk|smoke|smoking|using|gambl\\w*|high) (?:\\w+ )?(?:every ?day|every night|all day|all the time|too much|again)', '(?:nobody|no one|noone) (?:\\w+ )?(?:called|calls|visits?|visited|talks?|speaks?|rings?|texts?|comes|knows im|would notice|wants me|likes me)', '(?:drugs?|alcohol|drinking|gambling|gambler) (?:\\w+ )?(?:problem|addiction|habit)', '(?:hear|hearing) voices', '(?:lump|swollen|infected|dizzy|faint\\w*|seizure|allergic|burnt myself|cant swallow|wound|stitches|broken (?:arm|leg|bone|wrist|ankle|foot))', '(?:hiv|std|sti|abortion|contraception|morning after pill|vaccin\\w*)', '(?:glasses|hearing aid|eye test)', '(?:need|want) (?:\\w+ )?(?:rehab|therapy|counselling|counseling)',
  ], 'doctor|doctors|dentist|hospital|clinic|medicine|medication|ill|sick|fever|pain|lonely|loneliness|depressed|depression|helpline|addiction|vaccine|contraception|nurse|toothache'],
  legal: [[
    '(?:taking|take|took|takes) (?:me|us|him|her) to court',    '(?:need|find|get|afford|free|see|want|a) (?:\\w+ )?(?:lawyers?|solicitors?|attorneys?|legal \\w+)', '(?:court|legal) (?:\\w+ )?(?:letter|date|papers|case|hearing|order|summons|notice)', '(?:go|going|gone|taken|taking|take|appear|been|letter|summons) (?:\\w+ ){0,2}(?:to|in|at|from|from the) (?:the )?court', 'summons', '(?:being|been|getting|is|are) su(?:ed|ing)', '(?:sued|suing) me', '(?:was|been|got|being|get) (?:arrested|charged)', 'arrested', '(?:in|to|from|of) (?:jail|prison)',
    '(?:know|are|what|my) (?:\\w+ )?(?:legal )?rights', 'legal (?:aid|help|advice|problem)', 'police (?:\\w+ ){0,2}(?:want|took|came|charged|stopped|questioned|interview)',
    '(?:front of|see|seeing|before) (?:a|the) (?:judge|magistrate)', '(?:judge|magistrate|bailed|on bail|probation|parole)', '(?:legal|lawyers?) (?:letter|fees|costs)', '(?:cant|dont) (?:\\w+ )?afford (?:\\w+ )?(?:lawyer|solicitor|court)', '(?:accused|blamed) (?:\\w+ )?of', 'police (?:record|station|interview)',
  ], 'lawyer|lawyers|solicitor|legal|attorney|lawsuit'],
  work: [[
    '(?:lost|losing|lose) (?:my |his |her |our |the |a )?(?:job|jobs|work)\\b', '(?:need|find|get|finding|getting|want|looking for|look for|any|no|without|apply for|out of) (?:\\w+ ){0,2}(?:work|job|jobs|employment)\\b', 'laid off', '(?:got|was|been|get|being|were|am|im) (?:\\w+ )?(?:fired|sacked|made redundant|let go|dismissed)', '(?:fired|sacked) me', '(?:let|letting) (?:me|us) go(?: because| from|$)', 'redundan\\w*', '(?:im|been|were|am) (?:\\w+ )?unemployed',
    '(?:boss|employer|work|company|they|manager|job|agency|he|she) (?:\\w+ ){0,3}(?:not|hasnt|havent|wont|didnt|doesnt|dont|isnt|refus\\w*|never|stopped|late) (?:\\w+ ){0,2}(?:pay|paid|paying)\\b', '(?:unpaid|stolen|owed|minimum|my|missing|steal\\w*) (?:wages?|salary|overtime)', '(?:not|havent|hasnt|didnt|never) (?:\\w+ ){0,2}(?:been paid|got paid|get paid|paid me)', 'underpaid', 'unfair dismissal', '(?:hours|shifts) (?:\\w+ ){0,2}cut', '(?:hurt|injured|accident) at work', 'my boss',
    '(?:hire|hires|hiring|employ|employs) (?:me|people like)', '(?:job|work) (?:interview|centre|center|application|search|hunting)', '(?:kept|keeps|keeping|took|takes|stole|taking) (?:\\w+ )?my (?:tips|wages?|pay|last pay)', '(?:last|final) (?:pay ?(?:check|cheque|packet|slip)?|wages?) (?:\\w+ ){0,3}(?:never|not|late|missing|kept)', '(?:zero|no) hours contract', '(?:cash in hand|day labou?r)', '(?:lost|losing) (?:\\w+ )?shifts', '(?:contract|company|factory|shop) (?:\\w+ ){0,2}(?:closed|closing|shut down|ended)', '(?:manager|boss|supervisor) (?:\\w+ ){0,3}(?:shouts?|bull\\w+|screams?|unfair|threatens)',
  ], 'job|jobs|unemployed|unemployment|wages|wage|employer|employment|salary|redundancy|sacked'],
  family: [[
    '(?:my|our|the) (?:\\w+ )?(?:toddler|baby|kids?|children|little one) (?:\\w+ ){0,3}(?:nothing|no|needs?|without) (?:\\w+ ){0,3}(?:wear|clothes|shoes|coat|cot|nappies|diapers)',
    'pregnan\\w*', '(?:had|having|have|expecting) (?:\\w+ ){0,3}(?:baby|twins)', 'new ?born', 'new (?:baby|mum|mom|mother|dad|parent)', 'child (?:support|benefit|maintenance|care|protection)', 'childcare', 'custody', 'divorc\\w*', '(?:look after|looking after|care for|cope with|raising|bring up) (?:\\w+ )?(?:kids?|children|child|baby|grandchildren|grandkids)', '(?:nappies|diapers|baby (?:formula|milk|clothes|food|things)|pram|breastfeed\\w*)',
    'expecting (?:our|my|a|another)\\b', 'single (?:mum|mom|mother|dad|father|parent)', '(?:take|took|taken|taking|see|seeing) (?:away )?my (?:kids?|children|child|son|daughter|baby)(?: away)?', 'baby (?:\\w+ ){0,3}(?:crying|sleep|born|due)', '(?:my|our) (?:son|daughter|child|kid|teenager) (?:\\w+ ){0,3}(?:missing|ran away|run away|in trouble|out of control|wont listen)',
    'let me (?:see|speak to|talk to|visit) (?:my|our) (?:\\w+ )?(?:kids?|children|child|son|daughter|girl|boy|baby|grandchildren)', '(?:giv\\w+|gave|after|before) birth', '(?:social (?:services|workers?)|foster care)', '(?:first|second|third|another) (?:baby|child)', '(?:my|our) (?:little|small|young) (?:one|girl|boy|ones)', '(?:splitting|split|separat\\w*) (?:up )?(?:from|with) my (?:husband|wife|partner)', '(?:trimester|ultrasound|due date|labour pains|contractions)',
  ], 'baby|childcare|adoption|parenting|fostering|divorce|midwife'],
  documents: [[
    `(?:lost|lose|stole|stolen|steal|need|get|getting|renew|no|without|expired|replace|got|apply for|a new|have) (?:\\w+ ){0,3}${CARD}\\b`, `${CARD} (?:\\w+ ){0,3}(?:stolen|lost|expired|missing|ran out|runs out|burn\\w*|taken|out of date)`, 'birth certificate', '(?:marriage|death) certificate', '(?:lost|stole|stolen|took) (?:\\w+ )?(?:wallet|purse|handbag)', '(?:wallet|purse|handbag|bag) (?:\\w+ ){0,3}(?:stolen|lost|gone)', 'prove who i am', 'register (?:\\w+ ){0,2}(?:birth|baby|marriage)', 'undocumented',
    '(?:id|identity|papers|documents|passport) (?:\\w+ ){0,5}(?:bank account|work|job|benefits|prove)', '(?:bank account) (?:\\w+ ){0,4}(?:id|papers|address|documents)', '(?:change|changing) my (?:legal )?name', 'proof of (?:address|identity|id|age)',
  ], 'passport|papers|identity|documents'],
  disability: [[
    'disab(?:led|ility|ilities)', 'wheelchair', '(?:im|my|a|a full time) carer', '(?:caring|care) for (?:my|a) (?:disabled|sick|ill)', 'cant (?:walk|see|hear|move)\\b', '(?:im|is|going|gone|am) (?:\\w+ )?(?:blind|deaf|autistic)', 'special needs', `(?:${KIN}|has) (?:\\w+ ){0,3}(?:autism|autistic|down syndrome|cerebral palsy)`, '(?:cant|too (?:ill|sick)) (?:\\w+ ){0,3}work (?:any ?more|because|due)', 'too (?:ill|sick|unwell) to work',
    '(?:ramp|stairlift|walking (?:frame|stick)|crutches|mobility|prosthetic|sign language|guide dog|grab rails?)', '(?:lost|losing) my (?:sight|hearing|leg|arm|eyesight)', '(?:chronic|long term|permanent) (?:\\w+ )?(?:illness|condition|injury|pain)', '(?:respite|care worker|home help|support worker)',
  ], 'carer|blind|deaf|autism'],
  older: [[
    `(?:${KIN}|he|she|im|who) (?:\\w+ ){0,4}(?:6[5-9]|[789]\\d|10\\d)\\b`, 'dementia', 'alzheimers?', '(?:elderly|old|ageing|aging|older) (?:people|person|parents?|mum|mom|mother|dad|father|neighbour|neighbor|relative|gran\\w*|man|lady|woman)', '(?:care|nursing|old peoples|retirement) home', '(?:aged|elderly|home) care', '(?:my|the|state|old age|get|claim|a|no) (?:\\w+ )?pension\\b', `${KIN} (?:\\w+ ){0,4}(?:falling|forgetting|forgets|falls)`, 'about to retire',
    '(?:too )?old (?:and|to) (?:\\w+ ){0,3}(?:alone|live alone|manage|look after)', 'meals on wheels', '(?:mum|mom|mother|dad|father|gran\\w*|nan|nana|grandpa|grandad) (?:\\w+ ){0,3}(?:cant (?:manage|cope|live|look after)|wander\\w*|confused|memory)',
  ], 'pension|pensioner|elderly|retirement'],
  migration: [['(?:no|have|legal|immigration|settled) status', 'came (?:here )?(?:by|on|in) (?:a )?(?:boat|lorry|truck|foot)', '(?:my|a|need|get|no|student|work|for|tourist) (?:\\w+ )?visa\\b', 'visa (?:\\w+ ){0,3}(?:expire\\w*|runs? out|ran out|refused|rejected|denied|cancel\\w*)', '(?:im|as|seek\\w*|claim|apply for|are|were) (?:\\w+ )?(?:refugees?|asylum)', 'deport\\w*', '(?:work|residence|residency) permit', '(?:get|apply for|become) (?:\\w+ )?citizen(?:ship)?', 'immigration (?:\\w+ )?(?:help|lawyer|office|papers|status)', 'new (?:in|to) (?:this|the) country', 'fled (?:\\w+ ){0,3}(?:war|country|home)',
    '(?:papers|permit|visa|status) (?:\\w+ ){0,4}(?:stay|remain) (?:in|here)', '(?:just |recently )?(?:arrived|came|moved) (?:\\w+ ){0,3}(?:from another|this|to the) country', '(?:border|asylum|refugee) (?:camp|centre|center|hotel|claim)', '(?:send|sending|sent) me back to my country', 'interpreter',],
    'visa|refugee|refugees|asylum|immigration|citizenship|migrant'],
  disaster: [['(?:house|home|flat|street|we|town|village|everything|room|car) (?:\\w+ ){0,3}(?:flood\\w*|burn(?:t|ed)|burning|washed away|on fire|destroyed)', '(?:flood|fire|storm|cyclone|hurricane|earthquake|tornado) (?:\\w+ ){0,4}(?:my|our|took|destroyed|damaged|coming|near|warnings?|hit|in my)', '(?:lost|damaged|destroyed) (?:\\w+ ){0,4}(?:flood|fire|storm|cyclone|hurricane|earthquake)\\w*', 'evacuat\\w*',
    '(?:water|smoke|flames|river) (?:\\w+ ){0,4}(?:in|into|rising|near|coming) (?:\\w+ ){0,2}(?:house|home|street|flat)', '(?:roof|house) (?:\\w+ ){0,2}(?:blew|blown|collapsed|fell)',],
    'flood|flooded|floods|cyclone|hurricane|earthquake|bushfire|wildfire|tornado|typhoon|tsunami|landslide'],
  complaint: [[
    '(?:been|was|got|being|think|get|were|im) (?:\\w+ ){0,3}(?:scammed|conned|tricked|cheated|ripped off|hacked|defrauded|blackmailed)', '(?:is|was|think|might be|maybe) (?:\\w+ ){0,2}(?:a )?scams?\\b', '(?:scammer|scammers|fraudsters?|identity theft|blackmail\\w*)', '(?:scam|scammed|fraud) (?:\\w+ ){0,4}(?:me|my|money|savings|bank|report)', '(?:report|fell for|victim) (?:\\w+ ){0,3}(?:scam|fraud)', '(?:stole|took|taken|stolen|emptied) (?:\\w+ ){0,3}(?:savings|money|bank|account|card details)',
    '(?:money|savings|account|card) (?:\\w+ ){0,3}(?:gone|stolen|emptied|disappeared|hacked)', '(?:said|says|saying|pretend\\w*|claim\\w*) (?:\\w+ ){0,3}(?:bank|police|tax|government|microsoft)', '(?:gave|sent|given) (?:\\w+ ){0,4}(?:bank details|card number|my pin|money to (?:a stranger|someone))', '(?:make|file|report|a|to) (?:\\w+ )?compla(?:in|int)\\b', 'discriminat\\w*', '(?:treated|treat) (?:\\w+ )?(?:unfairly|badly|differently)', '(?:asking|asked|ask|wants?|paid?) (?:\\w+ ){0,3}bribes?', '(?:wont|refus\\w+) (?:\\w+ ){0,4}refund',
    '(?:bought|ordered|paid for) (?:\\w+ ){0,6}(?:never|didnt|not|hasnt|fake|broken) (?:\\w+ )?(?:came|come|arrived?|turned up|delivered|work\\w*|sent)', '(?:website|site|shop|seller|company|builder) (?:\\w+ ){0,3}(?:vanished|disappeared|gone|wont reply|fake|cheated|took my money)', '(?:fake|suspicious|strange|weird|dodgy) (?:call|text|email|message|website|link|job|caller)', 'clicked (?:\\w+ ){0,3}link', '(?:someone|somebody|they) (?:\\w+ ){0,2}(?:got into|hacked|using) (?:\\w+ )?my (?:account|card|name|email)', '(?:gift cards?|bitcoin|crypto\\w*) (?:\\w+ ){0,4}(?:pay|send|gone|lost)', '(?:racist|racism|sexist|homophobic)', '(?:won|win) (?:\\w+ ){0,3}lottery',
  ], 'scam|scams|scammed|fraud|complaint|complain|discrimination|corruption|bribe|ombudsman'],
  tax: [['tax(?:es)? (?:return|refund|office|bill|debt|number|help|form|back)', '(?:pay|paying|owe|file|do|my) (?:\\w+ )?tax(?:es)?'], 'tax|taxes'],
  vote: [['(?:register|enrol|enroll|how|where|want|can i|am i|able|registered) (?:\\w+ ){0,3}(?:to )?vote', 'polling (?:station|place)'], 'vote|voting'],
  learning: [[`(?:my|our) (?:\\w+ )?(?:kids?|children|child|son|daughter) (?:\\w+ ){0,5}(?:school|homework|nursery|exams?)`, 'school (?:fees|place|uniform|books|meals)', '(?:student|study|college|university) (?:loan|grant|fees|debt)', 'scholarships?', '(?:go|going|get|back) (?:\\w+ )?(?:to|into) (?:school|college|university|uni)', '(?:finish|left|leave) school', 'enrol\\w* (?:\\w+ ){0,3}(?:school|college|university)'],
    'school|scholarship|university'],
  business: [['(?:start|starting|open|opening|set up|setting up|register|run|running) (?:\\w+ ){0,3}(?:business|shop|company|stall|cafe)', 'self employed', 'my (?:\\w+ )?business', 'be my own boss'], 'business'],
  death: [[
    `(?:my|our|his|her) (?:\\w+ ){0,3}${KIN}(?: \\w+){0,3} (?:died|dead|dying|passed(?: away| on)?|killed|death)\\b`, `(?:died|death|loss|killed)(?: \\w+){0,2} (?:my|our) (?:\\w+ )?${KIN}`, `(?:lost|losing|miss|missing) (?:my|our) (?:\\w+ )?${KIN}\\b(?! (?:at|in|number|phone))`, '(?:someone|somebody|who|he|she|they)(?: \\w+){0,2} (?:died|passed away|has died|is dead)', 'passed away', '(?:pay|plan|arrange|organise|organize|afford|for|a|the) (?:\\w+ ){0,2}funeral', 'griev\\w*', 'bereave\\w*', '(?:im|now a|a|been) wido\\w+', 'miscarr\\w*', 'stillb\\w*', '(?:cope|coping|deal|dealing) with (?:\\w+ )?(?:death|grief|loss)',
    '(?:buried?|burial|cremat\\w*|coffin|will and testament|inheritance)', '(?:husband|wife|mum|mom|mother|dad|father|son|daughter|brother|sister|partner|friend|baby|gran\\w*|nan|nana) (?:\\w+ ){0,2}(?:passed|died|is gone|took (?:his|her) (?:own )?life)',
  ], 'funeral|grief|bereavement|widow|widower|cremation|died'],
};
/** A sentence about something else in LifeLink: to listen to, to read, to learn, or how the app works. */
const ELSEWHERE = new RegExp('\\b(?:play|playing|listen|songs?|music|radio|films?|movies?|watch|games?|podcast|album|teach me|learn|learning|lessons?|courses?|quiz|recipes?|cook|cooking|news|headlines?|story|stories|poem|draw|drawing|paint|read about|book about|books|history of|in this app|this app|lifelink|passcode|text size|dark mode|dark theme|settings)\\b');
/** "I cannot afford" says that money is short; what it is needed for says more. */
const SHORT = /\b(?:no money|cant (?:afford|pay)|not enough money|struggl\w+ (?:to pay|for money)|(?:too|so) (?:poor|expensive)|poor)\b/;
/** Questions about the world, and things to do at home: not a call for help, unless there is trouble in them too. */
export const ASKS_HOW = /^(?:what is (?:a|an|the)|who (?:won|is|was|invented|wrote)|did|is it|when (?:did|was|is)|why (?:is|are|do|does)|how (?:do|does|did) (?!i|we|you)|how (?:big|far|old|tall|long)|best way|volunteer)\b/;
const OWN_TROUBLE = /\b(?:i|im|ive|me|my|we|us|our)\b/;
/** Not about a person, or not about the need. */
const NOT_THAT = /\b(?:phone|battery|laptop|tablet|computer|car|plant|cat|dog|screen) (?:is |has |just |suddenly )*(?:dead|died|dying|broke)\b|\bbroke (?:my|the|his|her) (?:phone|screen|laptop|tablet|car|glasses)\b|\b(?:sick|tired) of (?:this|the|all|my|waiting)\b|\blost my (?:phone number|passcode|password|notes?|place|way)\b|\bfood for thought\b|\bhungry for (?!food)\w+|\boff sick\b|\bbroke up\b|\b(?:animal|dog|cat) shelters?\b|\bdoctor who\b|\b(?:job|death) (?:of|star|metal)\b|\bbaby (?:names?|shark|yoda)\b/g;

/**
 * Everyday words around each need. Two of them in a sentence about oneself count as that need: "a bed for the night".
 * One alone is only a hint, which decides the order of the help topics when nothing else fits.
 */
const AROUND: Partial<Record<Need, string>> = {
  housing: 'bed|beds|night|tonight|sleep|sleeping|slept|roof|room|flat|house|home|apartment|flatmate|housemate|roommate|moved|move|moving|repossess\\w*|foreclos\\w*|owner|tent|outside|hotel|motel|caravan|sofa|couch|bags|belongings|leave|council|heating|rented|renting|property',
  food: 'bread|milk|dinner|breakfast|lunch|supper|eat|eating|ate|cupboards?|fridge|kitchen|hungry|kids|supermarket|coins|starve|thin|rice',
  money: 'pay|paid|paying|borrow\\w*|lend\\w*|lent|loan|interest|coins|cash|savings|bank|afford|cost|costs|price|prices|bill|double|owed?|owes|wage|cheap|expensive|heating|week|month|broke|poor|payment|payments',
  safety: 'hiding|hide|scared|afraid|frightened|angry|anger|temper|drunk|weapon|knife|gun|follows|following|bathroom|locked|uncle|stepdad|husband|boyfriend|partner|ex|him|touch\\w*|hurts?|night|room|secret|threat\\w*|screams?|escape|cry|crying|police|sex|bruis\\w*',
  health: 'chest|numb|tight|breath\\w*|arm|leg|heart|dizzy|slept|sleep|breakdown|eyes?|ears?|skin|stomach|blood|check|checked|lump|swollen|weak|tired|pills?|tablets?|hurts?|pain|sad|crying|cry|empty|alone|nobody|sick|ill|body|weight|pregnancy|drink|drinking|free|period|cough\\w*',
  legal: 'court|judge|lawyer|police|sign|signed|contract|rights|law|illegal|charge|charged|fine|fined|accused|sue|allowed|crime|criminal|evidence|witness',
  work: 'job|work|worked|working|hire|hired|boss|manager|wages?|paid|cleaner|driver|builder|cook|waiter|shifts?|cv|interview|skills?|employ\\w*|become|contract|factory|career|qualification|hours',
  family: 'baby|kids?|children|son|daughter|expecting|born|birth|mum|dad|husband|wife|marriage|married|separated|expect|toddler|teenager|school|pram|cot|midwife|grandchildren',
  documents: 'passport|id|papers|card|certificate|licence|form|forms|name|born|office|proof|bank|burned|lost|stolen',
  disability: 'chair|wheelchair|ramp|stairs|walk|walking|blind|deaf|carer|hearing|sight|disabled|crutches|autis\\w*|help',
  older: 'gran|granny|grandma|grandad|grandpa|nan|elderly|old|older|age|retired|pension|forgets|forget|falls|alone|8\\d|9\\d|7\\d',
  complaint: 'scam|gift|cards?|stranger|internet|online|fake|link|password|bitcoin|bank|account|refund|seller|website|money|sent|asked|call|called|email|unfair|treated',
  migration: 'country|border|passport|visa|papers|stay|asylum|war|language|foreign|permit|fled|embassy|translator|sponsor',
  death: 'died|dead|funeral|buried?|grave|ashes|coffin|widow|gone|loss|grief|goodbye|passed',
};
/** Someone speaks of themselves or their own people, or asks for something. */
const OWN = /\b(?:i|im|ive|me|my|we|us|our|he|she|they|him|her|help|need)\b/;

const RULES = NEEDS.map((need) => {
  const [said, words] = SAID[need];
  return { need, said: said.map((p) => new RegExp(`\\b(?:${p})`)), word: new RegExp(`\\b(?:${words})\\b`), around: AROUND[need] ? new RegExp(`\\b(?:${AROUND[need]})\\b`, 'g') : undefined };
});

/** Words worth mending when they are misspelt. Only long ones: short words are too easily something else. */
const MEND = [...new Set(('homeless housing landlord eviction evicted tenant mortgage accommodation shelter hungry groceries starving benefits welfare electricity bailiff violence violent abused abusive assault scared frightened unsafe ' +
  'doctor doctors dentist hospital medicine medication toothache depressed depression lonely suicide suicidal pregnant pregnancy lawyer solicitor arrested custody divorce unemployed employer redundant children childcare passport certificate documents identity ' +
  'disabled disability wheelchair pension elderly dementia refugee asylum immigration citizenship flooded earthquake scammed scammer complaint discrimination funeral apartment stressed anxious anxiety sleeping husband boyfriend girlfriend partner').split(' '))];
const KNOWN: Record<string, string> = {
  hous: 'house', howse: 'house', appartment: 'apartment', mony: 'money', monny: 'money', monney: 'money', muney: 'money', fud: 'food', foood: 'food', wrk: 'work', jobb: 'job', rentt: 'rent', dept: 'debt', dets: 'debts', docter: 'doctor', docters: 'doctors',
  hospitle: 'hospital', hosptial: 'hospital', medecine: 'medicine', nowere: 'nowhere', nowear: 'nowhere', somwhere: 'somewhere', somewere: 'somewhere', sleap: 'sleep', slepe: 'sleep', eatt: 'eat', wer: 'where', hlep: 'help', halp: 'help', pls: 'please', u: 'you', bf: 'boyfriend', gf: 'girlfriend', hubby: 'husband',
  passaport: 'passport', pasport: 'passport', lisence: 'licence', papars: 'papers', lawer: 'lawyer', loyer: 'lawyer', funral: 'funeral', babby: 'baby', wich: 'which', pregnent: 'pregnant', kidz: 'kids', skool: 'school', tonite: 'tonight', tonigt: 'tonight', lonley: 'lonely', alown: 'alone', flatt: 'flat',
};
/** Whether one letter more, less, changed, or two swapped, makes the other word. */
export function oneOff(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return a === b;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return true;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}
export const mend = (word: string): string => {
  const known = KNOWN[word];
  if (known) return known;
  if (word.length < 6 || MEND.includes(word)) return word;
  return MEND.find((m) => m.length >= 6 && m[0] === word[0] && oneOff(word, m)) ?? word;
};
export const mendAll = (text: string): string => plainText(text).split(' ').map(mend).join(' ');

/** What can hurt someone most is shown first when two needs fit equally well. */
const GRAVE: readonly Need[] = ['death', 'safety'];
const LEAST = 2;
/** `needs`: what the sentence is about, the clearest first; empty when it is about something else. `hints`: what it may be about. */
export function readNeeds(sentence: string): { needs: Need[]; hints: Need[] } {
  const text = mendAll(sentence).replace(NOT_THAT, ' ');
  if (!text.trim() || (ASKS_HOW.test(text) && !OWN_TROUBLE.test(text))) return { needs: [], hints: [] };
  const elsewhere = ELSEWHERE.test(text);
  const found = RULES.map(({ need, said, word, around }) => {
    const times = said.filter((p) => p.test(text)).length;
    const near = !elsewhere && around && OWN.test(text) ? new Set(text.match(around)).size : 0;
    const score = (times ? 3 + times + (GRAVE.includes(need) ? 1 : 0) : 0) + (!elsewhere && word.test(text) ? 2 : 0) + (need === 'money' && !elsewhere && SHORT.test(text) ? 2.5 : 0);
    return { need, score: score || (near >= 2 ? near : 0), near };
  });
  const order = (a: { need: Need }, b: { need: Need }) => NEEDS.indexOf(a.need) - NEEDS.indexOf(b.need);
  const sure = found.filter((f) => f.score >= LEAST).sort((a, b) => b.score - a.score || b.near - a.near || order(a, b));
  const top = sure[0]?.score ?? 0;
  return {
    needs: sure.filter((f) => f.score >= top * 0.5).slice(0, 3).map((f) => f.need),
    hints: found.filter((f) => f.near > 0).sort((a, b) => b.near - a.near || order(a, b)).map((f) => f.need),
  };
}
export const needsOf = (sentence: string): Need[] => readNeeds(sentence).needs;
