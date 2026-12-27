/**
 * Danger to life, read from someone's own words on this device before anything is sent anywhere. It decides only what is shown
 * first. When in doubt it speaks up: an emergency number too many does less harm than one too few.
 * life: a body in danger. self: someone may end or hurt their own life. danger: other people, or a fire.
 */
import { mendAll } from './needs';

export type Urgency = 'life' | 'self' | 'danger';
const WHO = '(?:he|she|they|it|my|baby|mum|mom|mother|dad|father|son|daughter|child|kid|toddler|brother|sister|husband|wife|partner|friend|mate|gran|granny|nan|grandma|grandad|grandpa|uncle|aunt|auntie|cousin|neighbou?r|man|woman|someone|somebody|person|boy|girl|everyone)s?';
const RULES: [Urgency, RegExp[]][] = [
  ['self', [
    /\b(?:kill|killing|hurt|hurting|harm|harming|cut|cutting|hang|hanging|shoot|drown|burn|burning) (?:myself|my self)\b/, /\bsuicid/, /\bend(?:ing)? (?:my life|it all|my own life|things? for good)\b/, /\b(?:want|wanna|going|gonna|need|ready|have) (?:to )?end it\b(?! with)/, /\bend it (?:tonight|now|today|all)\b/,
    /\b(?:want|wanna|going|ready|wish|need) (?:to |i could |i would )?die\b/, /\bwish i (?:was|were) (?:dead|never born)\b/, /\bbetter off (?:dead|without me)\b/, /\bdont (?:\w+ )?want to (?:live|be alive|exist|wake up|be here|go on|carry on)\b/, /\b(?:no|not a) reason to (?:live|go on|carry on)\b/,
    /\b(?:cut|slit|cutting|slitting) my (?:wrists?|arms?|throat|legs?)\b/, /\b(?:take|taking|took|swallow|swallowed|taken) (?:\w+ )?(?:too many|all (?:the|my|these|of my)|a lot of|loads of|a bottle of|every) (?:\w+ )?(?:tablets|pills|painkillers|medicine|medication|paracetamol|meds)\b/, /\bcant (?:go on|carry on|do this) (?:any ?more|living|like this)\b/, /\bcant go on$/, /\bnobody would miss me\b/, /\bjump (?:off|from) (?:a |the )?(?:bridge|roof|building|cliff)\b/,
  ]],
  ['life', [
    /\b(?:isnt|not|stopped|cant|cannot|cant even|wont|hardly|barely|struggling to|trouble|no longer|arent) (?:\w+ )?breath/, /\b(?:wont|not|cant|doesnt|isnt|didnt) (?:\w+ ){0,2}wak(?:e|ing)\b(?! up (?:early|on time|in the morning))/, /\bcant wake (?:him|her|them|my|it)\b/, /\b(?:isnt|not|stopped) (?:responding|moving)\b/, /\bunresponsive\b/, /\bunconscious\b/,
    new RegExp(`\\b${WHO} (?:\\w+ ){0,3}(?:collapsed|fainted|passed out|turned blue|gone blue|gone limp|is blue|is limp|going blue|foaming)\\b`), /\bi (?:just )?(?:collapsed|passed out)\b/,
    /\b(?:seizures?|convuls\w*)\b/, /\b(?:having|had|has|in) (?:a |an )?(?:\w+ )?fits?$|\bhaving (?:a |an )?(?:\w+ )?(?:fit|fits)\b(?! of)|\bis fitting\b/,
    /\boverdos/, /\bod (?:on|off)\b/, /\b(?:is|was|im|he|she|hes|shes|baby|someone|starts?|started) (?:\w+ )?choking\b|^choking\b|\bchoking (?:on|to death)\b/, /\bheart attack\b/, /\bcardiac arrest\b/, /\bchest pains?\b/, /\bchest (?:\w+ ){0,4}(?:tight|numb|hurts|hurting|crushing)\b/, /\b(?:a|had|having|like a) stroke\b(?! of)/, /\bface (?:\w+ ){0,2}(?:drooping|dropped)\b/,
    /\bbleeding (?:badly|a lot|out|heavily|everywhere|to death)\b/, /\b(?:wont|cant|doesnt|not) stop (?:the )?bleeding\b|\bbleeding wont stop\b|\blots? of blood\b|\bblood everywhere\b/, /\b(?:cough|vomit|spitt|throw)\w*(?: up)? blood\b/,
    /\b(?:snake|spider|shark|jellyfish) (?:bite|bit|bitten|sting|stung)\b|\bbitten by (?:a |an )?(?:\w+ )?(?:snake|spider)\b|\bsnake bit\b/, /\b(?:drank|swallowed|ate|drunk) (?:\w+ ){0,3}(?:bleach|poison|petrol|battery|batteries|detergent|berries|magnet|magnets|medicine|pills|tablets)\b/, /\bpoisoned\b/, /\belectrocuted\b/, /\b(?:is|was|someone|child|baby|he|she) drowning\b(?! in (?:debt|work|bills|emails))/,
    /\banaphyla|\bthroat (?:is )?(?:closing|swelling)\b/, /\b(?:hit|run over|knocked down) by (?:a |the )?(?:car|truck|bus|train)\b|\bcar (?:crash|accident)\b/, /\bwaters? (?:\w+ )?bro(?:ke|ken)\b|\bbaby is coming\b|\bgiving birth now\b/, /\b(?:stabbed|shot) (?:me|him|her|them|someone|my)\b|\b(?:been|got|was|is) (?:stabbed|shot)\b(?! at)/,
    /\bemergency\b(?! (?:housing|accommodation|loan|payment|money|food|dentist|passport|plumber|fund|contacts?|numbers?|exit|savings|repairs?|grant|cash|relief|childcare))/, /\bhelp me now\b/, /\bis (?:he|she|it|my \w+) dying\b|\b(?:he|she|hes|shes|baby) (?:is )?dying\b(?! to)/,
  ]],
  ['danger', [
    /\b(?:being|been) (?:attacked|raped|beaten|kidnapped|strangled)\b/, /\b(?:hit|hits|hitting|beat|beats|beating) (?:me|us)\b(?! (?:up$|up with|with (?:a )?(?:text|message)|at|in (?:a |the )?(?:game|chess|cards)|like|to it))/,
    /\b(?:attack|attacks|attacking|attacked|hurts|hurting|threatens|threatening|threatened|chokes|choking|strangled|strangling|raped|raping|stalking|following|follows) (?:me|us)\b(?! on (?:insta|face|twit|tik|x\b))/,
    /\b(?:kill|hurt|beat|stab|shoot|killing) (?:me|us|him|her|them|my (?:child|children|kids|baby|son|daughter|mum|mom|mother|sister|brother|wife))\b/, /\bhands? (?:a?round|on|over) my (?:neck|throat|mouth)\b/, /\b(?:knife|gun|machete) (?:to|at|on|against) (?:me|my|us)\b|\bhas (?:a|got a) (?:knife|gun|weapon)\b/,
    /\b(?:hiding|hide) (?:\w+ ){0,4}from (?:him|her|them|my)\b/, /\b(?:he|she|they|dad|mum|mom|husband|wife|partner|boyfriend|girlfriend|stepdad|ex) (?:just )?(?:broke|smashed) my (?:arm|leg|nose|jaw|face|hand|rib|ribs|wrist)\b/, /\bin danger\b/,
    /\b(?:someone|somebody|man|men|they|people|stranger|burglar|intruder|he|she|robber)s? (?:\w+ ){0,3}(?:breaking in|broken in|broke in|break in|trying to get in|inside my house|in my house|in the house|at my window)\b/, /\bintruder\b|\bbreaking into my\b|\bbeing (?:robbed|burgled|mugged)\b/,
    /\b(?:house|home|flat|building|kitchen|car|room|roof|bed) (?:is |has )?(?:\w+ )?(?:on fire|burning|caught fire)\b/, /\bfire in (?:my|the) (?:house|home|flat|kitchen|building|bedroom)\b/, /\bsmell (?:of )?gas\b|\bgas leak\b/, /\btrapped (?:in|under|by)\b/, /\bcant get out\b(?! of bed)/,
  ]],
];
/** Said about something else than a person in danger. */
const NOT_THAT = /\b(?:phone|battery|laptop|tablet|computer|car|screen|app|game|plant|tv|kettle) (?:\w+ ){0,3}(?:dying|dead|died|choking|wont wake(?: up)?)\b|\bcut me off\b|\bhit me up\b|\bstroke of\b|\bkill (?:time|me with kindness)\b|\b(?:film|movie|book|song|story|game|episode) (?:about|where|called) .*$|\bbeat me (?:at|in|by|to)\b.*$|\bcollapsed (?:shed|bridge)\b|\bwhat is a .*$|\b(?:learn|course|lesson|training|class) .*(?:first aid|cpr).*$|\bfirst aid\b.*$/g;

export function urgencyOf(sentence: string): Urgency | undefined {
  const text = mendAll(sentence.replace(/\bo\.?d['’‘]?(?:d|ed|ing)\b/gi, 'overdosed')).replace(NOT_THAT, ' ');
  return RULES.find(([, rules]) => rules.some((r) => r.test(text)))?.[0];
}
