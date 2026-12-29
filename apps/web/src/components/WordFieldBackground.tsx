const WORD_ROWS: readonly string[] = [
  "ALIAS • СЛОВО • GUESS • КОМАНДА • TIME • РАУНД • FRIENDS • ПОБЕДА • CARD • ИГРА • PLAY • МЫСЛЬ • VOICE • ЖЕСТ • KEY • СВЕТ • STAR • КНИГА • IDEA • ШАНС • SPEED • СКОРОСТЬ • MUSIC • ГОРОД • ECHO • ОСТРОВ",
  "ВРЕМЯ • GAME • ДРУЗЬЯ • TEAM • СМЕХ • LAUGH • ДУМАЙ • THINK • КАРТА • HINT • ОТВЕТ • ANSWER • СЧЁТ • SCORE • ТАЙМЕР • TIMER • МОСТ • BRIDGE • МОРЕ • OCEAN • ВЕТЕР • WIND • МЕЧТА • DREAM • КРУГ • START",
  "ОБЪЯСНИ • EXPLAIN • УГАДАЙ • CLUE • ФРАЗА • PHRASE • СМЫСЛ • STORY • ГОЛОС • SOUND • РИТМ • RHYTHM • ЗНАК • SIGN • ОБРАЗ • FOCUS • ШУТКА • SPARK • ХОД • MOVE • КОМПАС • COMPASS • МАЯК • STAGE • ЧАСЫ • CLOCK",
  "КОСМОС • SPACE • ЗВЕЗДА • LIGHT • КЛЮЧ • TALK • ТЕМА • WORD • ВЫЗОВ • WIN • ЗВУК • ROUND • СТАРТ • PLAY • СЛОВО • GUESS • РАУНД • TEAM • ПОБЕДА • TIME • СМЕХ • IDEA • ИГРА • ECHO • СВЕТ • KEY",
  "FRIENDS • КОМАНДА • THINK • МЫСЛЬ • LAUGH • ШУТКА • ANSWER • ОТВЕТ • TIMER • ТАЙМЕР • SCORE • СЧЁТ • OCEAN • МОРЕ • DREAM • МЕЧТА • BOOK • КНИГА • CITY • ГОРОД • MUSIC • МУЗЫКА • ISLAND • ОСТРОВ • WIND • ВЕТЕР",
  "СЛОВО • ALIAS • ЖЕСТ • VOICE • ПОДСКАЗКА • HINT • ИДЕЯ • IDEA • СКОРОСТЬ • SPEED • ВЫЗОВ • SPARK • КАРТА • CARD • ДРУЗЬЯ • FRIENDS • ВРЕМЯ • TIME • ПОБЕДА • WIN • УГАДАЙ • GUESS • РАУНД • ROUND • ХОД • MOVE",
  "BRIDGE • МОСТ • CLOCK • ЧАСЫ • COMPASS • КОМПАС • STAR • ЗВЕЗДА • LIGHT • СВЕТ • SOUND • ЗВУК • RHYTHM • РИТМ • STORY • ОБРАЗ • PHRASE • ФРАЗА • SIGN • ЗНАК • FOCUS • СМЫСЛ • STAGE • МАЯК • TALK • ГОЛОС",
  "ИГРА • GAME • КОМАНДА • TEAM • СМЕХ • LAUGH • ОБЪЯСНИ • EXPLAIN • ОТВЕТ • ANSWER • ШАНС • PLAY • КРУГ • START • КЛЮЧ • KEY • КОСМОС • SPACE • КНИГА • BOOK • МЕЧТА • DREAM • ГОРОД • CITY • МОРЕ • OCEAN",
  "TIME • ВРЕМЯ • WORD • СЛОВО • ROUND • РАУНД • WIN • ПОБЕДА • SCORE • СЧЁТ • TIMER • ТАЙМЕР • CLUE • ПОДСКАЗКА • THINK • ДУМАЙ • ECHO • ЗВУК • WIND • ВЕТЕР • MUSIC • МУЗЫКА • ISLAND • ОСТРОВ • CARD • КАРТА",
  "ДРУЗЬЯ • FRIENDS • МЫСЛЬ • IDEA • СКОРОСТЬ • SPEED • ШУТКА • SPARK • ЖЕСТ • VOICE • ФРАЗА • PHRASE • СМЫСЛ • FOCUS • УГАДАЙ • GUESS • СТАРТ • START • СВЕТ • LIGHT • МОСТ • BRIDGE • ЗВЕЗДА • STAR • ХОД • MOVE",
  "ALIAS • ИГРА • EXPLAIN • ОБЪЯСНИ • ANSWER • ОТВЕТ • TEAM • КОМАНДА • LAUGH • СМЕХ • STORY • ОБРАЗ • RHYTHM • РИТМ • SIGN • ЗНАК • COMPASS • КОМПАС • CLOCK • ЧАСЫ • SPACE • КОСМОС • BOOK • КНИГА • DREAM • МЕЧТА",
  "РАУНД • ROUND • СЛОВО • WORD • ВРЕМЯ • TIME • ПОБЕДА • WIN • СЧЁТ • SCORE • ТАЙМЕР • TIMER • КЛЮЧ • KEY • ГОРОД • CITY • МОРЕ • OCEAN • ВЕТЕР • WIND • МАЯК • STAGE • ГОЛОС • TALK • ШАНС • PLAY",
  "GUESS • УГАДАЙ • HINT • ПОДСКАЗКА • THINK • ДУМАЙ • CARD • КАРТА • SPEED • СКОРОСТЬ • SOUND • ЗВУК • IDEA • ИДЕЯ • MUSIC • МУЗЫКА • ISLAND • ОСТРОВ • ECHO • ТИШИНА • LIGHT • СВЕТ • STAR • ЗВЕЗДА • FOCUS • МЫСЛЬ",
  "КОМАНДА • TEAM • ДРУЗЬЯ • FRIENDS • ИГРА • GAME • СМЕХ • LAUGH • ЖЕСТ • VOICE • ФРАЗА • PHRASE • ХОД • MOVE • СТАРТ • START • МОСТ • BRIDGE • ЧАСЫ • CLOCK • КОМПАС • COMPASS • МЕЧТА • DREAM • КНИГА • BOOK",
  "WIN • ПОБЕДА • TIME • ВРЕМЯ • WORD • СЛОВО • ROUND • РАУНД • SCORE • СЧЁТ • CLUE • СМЫСЛ • EXPLAIN • ОБЪЯСНИ • SPARK • ШУТКА • SPACE • КОСМОС • OCEAN • МОРЕ • WIND • ВЕТЕР • CITY • ГОРОД • SIGN • ЗНАК",
  "ОТВЕТ • ANSWER • ТАЙМЕР • TIMER • КРУГ • PLAY • УГАДАЙ • GUESS • ШАНС • CHANCE • РИТМ • RHYTHM • ГОЛОС • TALK • ЗВУК • SOUND • КАРТА • CARD • СВЕТ • LIGHT • ОСТРОВ • ISLAND • МУЗЫКА • MUSIC • КЛЮЧ • KEY",
  "THINK • ДУМАЙ • IDEA • ИДЕЯ • FRIENDS • ДРУЗЬЯ • SPEED • СКОРОСТЬ • STORY • ОБРАЗ • FOCUS • ВЗГЛЯД • LAUGH • СМЕХ • STAGE • МАЯК • BRIDGE • МОСТ • STAR • ЗВЕЗДА • DREAM • МЕЧТА • ECHO • ТИШИНА • MOVE • ХОД",
  "СЛОВО • ALIAS • КОМАНДА • TEAM • ИГРА • GAME • ПОБЕДА • WIN • ВРЕМЯ • TIME • РАУНД • ROUND • СЧЁТ • SCORE • ЖЕСТ • VOICE • ФРАЗА • PHRASE • КНИГА • BOOK • КОСМОС • SPACE • КОМПАС • COMPASS • ЧАСЫ • CLOCK",
];

const TOTAL_ROWS = 54;

const ROW_COLORS = [
  "rgba(255, 255, 255, 0.16)",
  "rgba(255, 255, 255, 0.21)",
  "rgba(255, 255, 255, 0.13)",
  "rgba(255, 255, 255, 0.18)",
] as const;

export function WordFieldBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#080809]"
    >
      <div className="absolute left-1/2 top-1/2 flex w-[180vmax] -translate-x-1/2 -translate-y-1/2 rotate-[28deg] flex-col justify-center gap-3 sm:gap-3.5">
        {Array.from({ length: TOTAL_ROWS }, (_, idx) => {
          const rowText = WORD_ROWS[idx % WORD_ROWS.length];
          const segment = `${rowText} • ${rowText} •`;
          const durationSec = 140 + (idx % 5) * 18;
          const delaySec = -((idx * 23) % 130);
          const color = ROW_COLORS[idx % ROW_COLORS.length];

          return (
            <div key={idx} className="w-full overflow-hidden">
              <div
                className="alias-word-track font-normal uppercase leading-none tracking-[0.16em] text-xl sm:text-[26px]"
                style={{
                  color,
                  animationDuration: `${durationSec}s`,
                  animationDelay: `${delaySec}s`,
                }}
              >
                <span className="shrink-0 whitespace-nowrap pr-4">{segment}</span>
                <span className="shrink-0 whitespace-nowrap pr-4">{segment}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(8,8,9,0) 42%, rgba(5,5,6,0.52) 100%)",
        }}
      />
    </div>
  );
}
