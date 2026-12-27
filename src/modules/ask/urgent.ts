/** Read on this device before anything is sent anywhere. It only decides whether to show SOS and help first. */
const URGENT = [
  /\b(kill|hurt|harm|cut)(ing)?\s+(myself|my self|me)\b/, /\bsuicid/, /\bend (my|it) (life|all)\b/, /\b(want|going|ready) to die\b/, /\boverdos/,
  /\b(can'?t|cannot|not) breath/, /\bheart attack\b/, /\bchest pain/, /\bstroke\b/, /\bunconscious\b/, /\bbleeding (badly|a lot|out)\b/, /\bnot breathing\b/,
  /\b(being|been) (attacked|raped|stabbed|shot|beaten)\b/, /\b(hit|hits|hitting|beat|beats|beating|attack|attacks|attacking|hurts|hurting|threatens|threatening|chokes|choking|strangled|strangling|raped|raping|stalking|following) me\b/,
  /\b(kill|hurt|beat|stab|shoot) (me|my (child|children|kids|baby|son|daughter|mum|mom|mother|sister|brother|wife))\b/, /\bemergency\b/, /\bhouse (is )?on fire\b/,
  /\b(took|taken|swallowed) (too many|all (the|my)|a lot of) (tablets|pills|painkillers|medicine)\b/, /\bhands? (a?round|on|over) my (neck|throat|mouth)\b/, /\b(cough|vomit|spitt|throw)\w*( up)? blood\b/,
  /\b(knife|gun) (to|at|on|against) (me|my)\b/, /\b(hiding|hide) (\w+ ){0,4}from (him|her|them|my)\b/, /\b(he|she|they|dad|mum|mom|husband|wife|partner|boyfriend|girlfriend|stepdad|ex) (just )?(broke|smashed) my (arm|leg|nose|jaw|face|hand|rib|ribs|wrist)\b/, /\bchest (\w+ ){0,4}(tight|numb)\b/,
  /\bin danger\b/, /\bhelp me now\b/,
];
export const isUrgent = (text: string): boolean => {
  const plain = text.toLowerCase().replace(/[’‘]/g, "'");
  return URGENT.some((r) => r.test(plain));
};
