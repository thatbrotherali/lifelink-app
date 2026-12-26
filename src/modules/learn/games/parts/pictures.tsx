/** Twenty pictures drawn for LifeLink. They sit on the same pale steel tile in light and dark, so their colours stay the same. */
import type { ReactNode } from 'react';
import type { Word } from '../decision';

const INK = '#26323a';
const RED = '#c8402f';
const YELLOW = '#f2bd3a';
const BLUE = '#2f7fa8';
const SKY = '#bfe3f2';
const GREEN = '#4b8a4f';
const BROWN = '#8a5a35';
const PINK = '#f0a3ad';
const GREY = '#9aa7af';
const WHITE = '#ffffff';
const SKIN = '#b87a50';

const drawings: Record<Word, ReactNode> = {
  ball: (
    <>
      <circle cx="60" cy="60" r="44" fill={WHITE} />
      <path d="M60 60C52 40 54 26 66 16.500A44 44 0 0 1 101 44C86 42 72 46 60 60Z" fill={RED} />
      <path d="M60 60C80 60 92 70 97 84A44 44 0 0 1 58 104C66 90 66 74 60 60Z" fill={YELLOW} />
      <path d="M60 60C48 76 34 82 20 79A44 44 0 0 1 24 35C34 46 46 56 60 60Z" fill={BLUE} />
      <circle cx="60" cy="60" r="44" fill="none" />
      <circle cx="60" cy="60" r="6" fill={WHITE} />
    </>
  ),
  umbrella: (
    <>
      <path d="M60 14V20M60 58V94a10 10 0 0 0 20 0" fill="none" strokeWidth="6" />
      <path d="M12 64a48 46 0 0 1 96 0q-8-8-16 0-8-8-16 0-8-8-16 0-8-8-16 0-8-8-16 0-8-8-16 0Z" fill={RED} />
      <path d="M44 64Q44 34 60 18Q76 34 76 64" fill="none" />
    </>
  ),
  pig: (
    <>
      <path d="M99 58q12-2 9-11-5-5-8 1 1 5 8 3" fill="none" />
      <path d="M36 78V98H48V84M80 84V98H92V76" fill={PINK} />
      <ellipse cx="66" cy="62" rx="38" ry="28" fill={PINK} />
      <path d="M22 36 26 22 40 32ZM54 32 64 21 66 38Z" fill="#dd7f8d" />
      <circle cx="42" cy="54" r="24" fill={PINK} />
      <ellipse cx="38" cy="62" rx="12" ry="9" fill="#dd7f8d" />
      <path d="M34 60v4M42 60v4" strokeWidth="4" />
      <path d="M31 47v.01M51 47v.01" strokeWidth="6" />
    </>
  ),
  butterfly: (
    <>
      <path d="M57 56C46 24 22 16 14 26 8 40 20 62 57 62ZM63 56C74 24 98 16 106 26 112 40 100 62 63 62Z" fill="#e8862e" />
      <path d="M57 62C34 62 24 74 28 88 36 102 54 92 58 70ZM63 62C86 62 96 74 92 88 84 102 66 92 62 70Z" fill={YELLOW} />
      <circle cx="28" cy="38" r="6" fill={WHITE} /><circle cx="92" cy="38" r="6" fill={WHITE} />
      <circle cx="40" cy="82" r="4.5" fill={WHITE} /><circle cx="80" cy="82" r="4.5" fill={WHITE} />
      <path d="M58 40C54 28 48 22 42 20M62 40C66 28 72 22 78 20" fill="none" />
      <rect x="55" y="38" width="10" height="54" rx="5" fill={INK} />
    </>
  ),
  airplane: (
    <>
      <path d="M22 60 12 30H25L42 54Z" fill={BLUE} />
      <path d="M54 54 48 26H58L78 54Z" fill={GREY} />
      <path d="M14 58Q14 50 26 50H84Q106 52 110 64 104 74 84 74H38Q18 72 14 58Z" fill={WHITE} />
      <path d="M88 52Q100 54 105 61H90Z" fill={SKY} />
      <path d="M52 66 32 98H45L76 66Z" fill={BLUE} />
      <path d="M40 59v.01M50 59v.01M60 59v.01M70 59v.01M80 59v.01" strokeWidth="6" />
    </>
  ),
  car: (
    <>
      <path d="M10 82V66Q10 60 18 58L30 56 42 38Q44 35 49 35H74Q79 35 82 39L94 56 104 59Q110 61 110 68V82Z" fill={RED} />
      <path d="M39 56 48 42H60V56ZM67 56V42H75L85 56Z" fill={SKY} />
      <path d="M64 58V80M70 64h7" fill="none" />
      <path d="M103 66h7v7h-7z" fill={YELLOW} />
      <circle cx="34" cy="83" r="12" fill={INK} /><circle cx="34" cy="83" r="4" fill={WHITE} />
      <circle cx="87" cy="83" r="12" fill={INK} /><circle cx="87" cy="83" r="4" fill={WHITE} />
    </>
  ),
  mouse: (
    <>
      <path d="M94 82C112 84 114 66 104 60S98 42 110 38" fill="none" stroke="#c97f88" strokeWidth="5" />
      <path d="M12 76C20 58 36 50 58 50 84 50 98 64 98 80 98 88 92 92 84 92H34C22 92 14 86 12 76Z" fill={GREY} />
      <circle cx="40" cy="42" r="16" fill={GREY} /><circle cx="40" cy="42" r="9" fill={PINK} stroke="none" />
      <circle cx="58" cy="46" r="15" fill={GREY} /><circle cx="58" cy="46" r="8.5" fill={PINK} stroke="none" />
      <circle cx="12" cy="77" r="4" fill={PINK} />
      <path d="M31 68v.01" strokeWidth="7" />
      <path d="M22 80 8 88M24 83 14 95M20 76 6 74" fill="none" strokeWidth="2" />
      <path d="M36 92v5h10v-5M74 92v5h10v-5" fill={PINK} />
    </>
  ),
  hat: (
    <>
      <path d="M34 26Q60 20 86 26L82 76H38Z" fill={INK} />
      <path d="M37 60Q60 67 83 60L82 78H38Z" fill={RED} />
      <path d="M8 76Q8 70 18 74 60 88 102 74 112 70 112 76 108 94 60 96 12 94 8 76Z" fill={INK} />
      <path d="M46 32 48 52" stroke={GREY} />
    </>
  ),
  house: (
    <>
      <path d="M80 22H92V44H80Z" fill={BROWN} />
      <path d="M22 54H98V102H22Z" fill="#f4e3c1" />
      <path d="M10 58 60 16 110 58Z" fill={RED} />
      <path d="M52 74H70V102H52Z" fill={BLUE} />
      <path d="M66 89v.01" strokeWidth="5" />
      <path d="M30 68H44V82H30ZM78 68H92V82H78Z" fill={SKY} />
      <path d="M37 68V82M30 75H44M85 68V82M78 75H92" fill="none" strokeWidth="2" />
    </>
  ),
  cow: (
    <>
      <path d="M104 48Q114 60 108 78" fill="none" /><path d="M108 76v8" strokeWidth="7" />
      <path d="M46 74V100H56V80M88 78V100H98V70" fill={WHITE} />
      <path d="M42 42H94Q106 42 106 56V70Q106 80 94 80H50Q40 80 40 70Z" fill={WHITE} />
      <path d="M62 42H82Q84 58 74 58 62 60 62 42ZM88 80Q86 64 98 64 106 64 106 70 104 80 94 80Z" fill={INK} />
      <path d="M68 80Q68 90 76 90T84 80Z" fill={PINK} />
      <path d="M18 30Q10 24 14 14 18 24 28 26ZM46 30Q54 24 50 14 46 24 36 26Z" fill={YELLOW} />
      <path d="M16 36Q4 32 4 42 10 48 18 44ZM48 36Q60 32 60 42 54 48 46 44Z" fill={INK} />
      <path d="M18 28Q32 20 46 28L46 54Q46 72 32 72T18 54Z" fill={WHITE} />
      <path d="M34 24Q46 24 46 34V46Q34 46 34 24Z" fill={INK} />
      <ellipse cx="32" cy="63" rx="15" ry="11" fill={PINK} />
      <path d="M27 62v2M37 62v2" strokeWidth="4" /><path d="M25 44v.01" strokeWidth="6" />
      <path d="M39 42v.01" stroke={WHITE} strokeWidth="6" />
    </>
  ),
  bus: (
    <>
      <rect x="6" y="28" width="108" height="58" rx="8" fill={YELLOW} />
      <path d="M14 38H30V56H14ZM35 38H51V56H35ZM56 38H72V56H56Z" fill={SKY} />
      <path d="M78 38H92V84H78Z" fill={SKY} /><path d="M85 38V84" fill="none" strokeWidth="2" />
      <path d="M97 38H114V60H97Z" fill={SKY} />
      <path d="M7.5 66H76.5M93.5 66H112.5" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="butt" />
      <circle cx="30" cy="87" r="11" fill={INK} /><circle cx="30" cy="87" r="4" fill={WHITE} />
      <circle cx="68" cy="87" r="11" fill={INK} /><circle cx="68" cy="87" r="4" fill={WHITE} />
    </>
  ),
  tree: (
    <>
      <path d="M52 66 50 106H72L68 66Z" fill={BROWN} />
      <path d="M36 78A20 20 0 0 1 20 46 20 20 0 0 1 40 24 24 24 0 0 1 82 24 20 20 0 0 1 100 48 20 20 0 0 1 84 78Q72 84 60 78 48 84 36 78Z" fill={GREEN} />
      <path d="M40 46q6-8 14-4M66 60q8 4 14-4M72 34q6 0 8 6" fill="none" stroke="#2f6335" />
    </>
  ),
  flower: (
    <>
      <path d="M60 62V110" fill="none" stroke={GREEN} strokeWidth="6" />
      <path d="M60 100Q36 100 32 80 56 78 60 100ZM60 92Q84 92 88 72 64 72 60 92Z" fill={GREEN} />
      {[0, 60, 120, 180, 240, 300].map((turn) => (
        <ellipse key={turn} cx="60" cy="20" rx="11" ry="15" fill={PINK} transform={`rotate(${turn} 60 40)`} />
      ))}
      <circle cx="60" cy="40" r="11" fill={YELLOW} />
    </>
  ),
  bee: (
    <>
      <ellipse cx="52" cy="34" rx="13" ry="22" fill={WHITE} transform="rotate(-24 52 34)" />
      <ellipse cx="76" cy="34" rx="13" ry="22" fill={WHITE} transform="rotate(18 76 34)" />
      <path d="M102 66 114 70 102 76Z" fill={INK} />
      <ellipse cx="68" cy="70" rx="37" ry="24" fill={YELLOW} />
      <path d="M58 47Q50 70 58 93L68 94Q60 70 68 46ZM80 48Q74 70 80 92L90 89Q86 70 90 51Z" fill={INK} strokeWidth="1" />
      <circle cx="30" cy="66" r="18" fill={YELLOW} />
      <path d="M24 49Q20 36 10 36M34 48Q34 34 26 28" fill="none" />
      <path d="M24 64v.01" strokeWidth="8" /><path d="M20 74q5 4 10 0" fill="none" />
    </>
  ),
  cup: (
    <>
      <path d="M84 48H94A14 14 0 0 1 94 80H82" fill="none" strokeWidth="13" />
      <path d="M84 48H94A14 14 0 0 1 94 80H82" fill="none" stroke={BLUE} strokeWidth="7" />
      <path d="M24 38H86L82 90Q81 100 71 100H39Q29 100 28 90Z" fill={BLUE} />
      <ellipse cx="55" cy="38" rx="31" ry="9" fill={WHITE} /><ellipse cx="55" cy="40" rx="24" ry="5" fill={BROWN} stroke="none" />
      <path d="M46 24q-6-6 0-12M62 24q-6-6 0-12" fill="none" stroke={GREY} />
    </>
  ),
  ballerina: (
    <>
      <path d="M57 62 54 112M63 62 84 82 58 88" fill="none" strokeWidth="9" />
      <path d="M57 62 54 106M63 62 84 82 64 86.5" fill="none" stroke={SKIN} strokeWidth="5" />
      <path d="M54.5 104 54 113M63 86.8 57 88.3" fill="none" stroke="#d9607a" strokeWidth="5.5" />
      <path d="M54 38Q34 30 50 9M66 38Q86 30 70 9" fill="none" strokeWidth="8" />
      <path d="M54 38Q34 30 50 9M66 38Q86 30 70 9" fill="none" stroke={SKIN} strokeWidth="4" />
      <path d="M53 34H67L65 56H55Z" fill="#d9607a" />
      <path d="M20 62Q36 46 60 52 84 46 100 62 92 70 84 65 76 73 68 67 60 74 52 67 44 73 36 65 28 70 20 62Z" fill={PINK} />
      <circle cx="60" cy="11" r="5" fill={INK} />
      <circle cx="60" cy="22" r="9" fill={SKIN} />
      <path d="M51 21Q52 12 60 12T69 21Q60 14 51 21Z" fill={INK} strokeWidth="1.5" />
    </>
  ),
  bird: (
    <>
      <path d="M56 92v12M66 92v12M50 104h10M62 104h10" fill="none" />
      <path d="M82 62 114 44 108 72Z" fill="#23627f" />
      <path d="M18 44A21 21 0 0 1 58 36Q66 50 88 56 102 62 96 76 86 94 60 94 30 92 26 58Z" fill={BLUE} />
      <path d="M27 62Q42 60 50 74 52 86 46 91 28 84 27 62Z" fill="#e8862e" stroke="none" />
      <path d="M54 58Q76 60 88 74 70 88 58 78 50 70 54 58Z" fill="#23627f" />
      <path d="M19 38 4 47 20 52Z" fill={YELLOW} />
      <circle cx="35" cy="42" r="5.5" fill={WHITE} strokeWidth="2" /><path d="M34 42v.01" strokeWidth="5" />
    </>
  ),
  chair: (
    <>
      <path d="M40 78V100H47V78ZM73 78V100H80V78Z" fill="#6d4526" />
      <path d="M33 10H42V64H33ZM78 10H87V64H78Z" fill={BROWN} />
      <path d="M42 16H78V25H42ZM42 32H78V41H42ZM42 48H78V56H42Z" fill={BROWN} />
      <path d="M26 80H36V110H26ZM84 80H94V110H84Z" fill={BROWN} />
      <path d="M33 60H87L96 74V84H24V74Z" fill={RED} />
      <path d="M24 74H96" fill="none" />
    </>
  ),
  book: (
    <>
      <path d="M8 30H112V98H66Q60 104 54 98H8Z" fill={RED} />
      <path d="M60 32Q40 18 15 25V88Q40 82 60 95Z" fill={WHITE} />
      <path d="M60 32Q80 18 105 25V88Q80 82 60 95Z" fill={WHITE} />
      <path d="M24 38Q38 36 50 43M24 50Q38 48 50 55M24 62Q38 60 50 67M96 38Q82 36 70 43M96 50Q82 48 70 55M96 62Q82 60 70 67" fill="none" stroke={GREY} />
    </>
  ),
  cherry: (
    <>
      <path d="M36 72Q42 38 74 14 74 46 82 70" fill="none" stroke="#3c6140" strokeWidth="5" />
      <path d="M74 14Q96 6 112 26 90 38 74 14Z" fill={GREEN} />
      <circle cx="36" cy="84" r="21" fill={RED} /><circle cx="84" cy="84" r="21" fill={RED} />
      <path d="M31 67Q36 72 42 67M79 67Q84 72 90 67" fill="none" />
      <path d="M23 82Q24 75 30 73M71 82Q72 75 78 73" fill="none" stroke={WHITE} strokeWidth="4" />
    </>
  ),
};

/** `label` is what a screen reader says. Leave it out where the picture is described nearby. */
export function Picture({ word, label }: { word: Word; label?: string }) {
  return (
    <svg className="learn-g-picture" viewBox="0 0 120 120" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {drawings[word]}
    </svg>
  );
}
