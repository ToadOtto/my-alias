export const ru = {
  appName: "My Alias",
  tagline: "Командная онлайн-игра до 8 игроков",
  homeSubtitle:
    "Создайте комнату-лобби, позовите друзей по коду или ссылке и объясняйте слова на скорость — на русском или английском.",
  yourName: "Ваше имя",
  namePlaceholder: "Например, Алекс",
  createRoom: "Создать комнату",
  creating: "Создание...",
  orJoin: "или войти по коду",
  roomCodePlaceholder: "ABCD",
  joinRoom: "Войти",
  localModeButton: "Локальный режим (1 устройство)",
  localModeSubtitle: "По очереди на одном экране, без кода комнаты",
  localBadge: "Локально",
  localSetupTitle: "Локальная игра",
  localSetupSubtitle:
    "Добавьте игроков в команды (до 8) и передавайте устройство по очереди.",
  localAddPlayerPlaceholder: "Имя игрока",
  localAddPlayerBtn: "Добавить",
  localMovePlayer: "Перенести в другую команду",
  localRemovePlayer: "Удалить игрока",
  localMaxPlayersReached: "Достигнут лимит: 8 игроков",
  localPassDeviceLabel: "Передайте устройство игроку",
  localLoadingWords: "Загрузка слов...",
  localEditSetup: "К настройкам команд",
  localOfflineDeckNote:
    "Используется встроенный оффлайн-словарь (40 слов), так как сервер слов недоступен.",
  invalidCode: "Введите 4-значный код комнаты",
  enterNameError: "Сначала введите имя",
  serverOffline: "Сервер комнат сейчас недоступен. Проверьте, запущен ли Cloudflare Worker.",
  wordsReadyBadge: "Словарь",
  wordsCountUnit: "слов",
  rulesTitle: "Как играть",
  rules: [
    "До 8 игроков делятся на 2–4 команды.",
    "Один объясняет слова без однокоренных, команда отгадывает.",
    "«Засчёт» даёт +1 очко, «Скип» — 0 или −1 по настройке комнаты.",
    "В конце хода можно исправить случайное нажатие и передать ход дальше.",
  ],

  // Navbar
  soundOn: "Звук вкл.",
  soundOff: "Звук выкл.",
  connected: "Онлайн",
  connecting: "Подключение...",
  disconnected: "Нет связи",

  // Lobby
  roomCode: "Код комнаты",
  copyLink: "Скопировать ссылку",
  copied: "Скопировано!",
  playersCount: "Игроки",
  teamsTitle: "Команды",
  addTeam: "Добавить команду",
  removeTeam: "Удалить",
  joinTeam: "Войти в команду",
  yourTeam: "Вы здесь",
  hostBadge: "Хост",
  offlineBadge: "офлайн",
  emptyTeam: "Пока никого нет",
  kickPlayer: "Убрать",
  settingsTitle: "Настройки комнаты",
  hostEditsHint: "Меняет только хост",
  turnDuration: "Время хода",
  secondsShort: "сек",
  targetScore: "Пунктов для победы",
  skipPenalty: "Штраф за «Скип»",
  skipPenaltyMinusOne: "−1 очко",
  skipPenaltyZero: "0 (без штрафа)",
  wordLanguage: "Язык словаря",
  wordLangRu: "Русский",
  wordLangEn: "English",
  difficulty: "Сложность слов",
  diffAll: "Все",
  diffEasy: "Лёгкие",
  diffMedium: "Средние",
  diffHard: "Сложные",
  startGame: "Начать игру",
  waitingHostStart: "Ожидаем, пока хост начнёт игру...",
  needTwoTeams: "Нужно минимум 2 команды с игроками",
  singlePlayerWarning:
    "В одной из команд всего 1 игрок. Для классического Alias нужно минимум 2, но вы можете играть/тестировать и так.",
  fallbackWordsWarning:
    "Подключён резервный мини-словарь (40 слов). Загрузите базу в Cloudflare D1 командой npm run words:seed:local (см. docs/WORDS_DATABASE_GUIDE.md).",

  // Scoreboard
  roundLabel: "Раунд",
  targetLabel: "Цель",
  pointsShort: "очк.",

  // Ready turn
  turnUpNext: "Следующий ход",
  explainerLabel: "Объясняет",
  guessersLabel: "Отгадывают",
  youExplainTitle: "Ваша очередь объяснять!",
  youExplainHint:
    "Нажмите кнопку ниже, когда команда готова. Не называйте слово и однокоренные.",
  startTurn: "Начать ход",
  waitingForExplainer: "Ожидаем, пока ведущий начнёт ход...",

  // Active turn
  timeLeft: "Осталось",
  skipButton: "Скип",
  correctButton: "Засчёт",
  hotkeysHint: "Клавиши: ← / A — Скип, → / D / Пробел — Засчёт",
  scoredLabel: "Засчёт",
  skippedLabel: "Скип",
  youGuessTitle: "Ваша команда отгадывает!",
  youGuessHint: "Слушайте ведущего и выкрикивайте варианты! Слово скрыто.",
  opponentTurnTitle: "Ход команды соперников",
  opponentTurnHint: "Следите за таймером и правилами объяснения.",
  wordsPlayedLabel: "Сыграно слов",

  // Review turn
  reviewTitle: "Проверка слов за ход",
  reviewSubtitleEditable:
    "Нажмите на любое слово, чтобы исправить случайный «Скип» или «Засчёт».",
  reviewSubtitleReadonly:
    "Ведущий или хост проверяет слова перед начислением очков.",
  noWordsPlayed: "За этот ход не было сыграно ни одного слова.",
  turnTotalDelta: "Итого за ход",
  confirmTurn: "Подтвердить и передать ход",
  waitingConfirm: "Ожидание подтверждения...",

  // Victory
  victoryTitle: "Победа!",
  playAgain: "Сыграть снова",
  waitingHostRematch: "Ожидание хоста для новой игры...",
  statGuessed: "Отгадано",
  statSkipped: "Пропущено",
  statTurns: "Ходов",
  statAccuracy: "Точность",

  // Join prompt
  joinRoomTitle: "Вход в комнату",
  roomNotFound: "Комната не найдена или ещё пуста — вы станете её хостом.",
  roomFullError: "В комнате уже максимум игроков (8).",
  enterAndJoin: "Присоединиться",
  backHome: "На главную",

  // Errors
  errors: {
    ROOM_FULL: "Комната заполнена (максимум 8 игроков).",
    NOT_HOST: "Это действие доступно только хосту.",
    NOT_EXPLAINER: "Только текущий ведущий может выполнить это действие.",
    INVALID_PHASE: "Действие недоступно на текущем этапе игры.",
    NOT_ENOUGH_TEAMS: "Для старта нужно минимум 2 команды с игроками.",
    KICKED: "Вы были исключены хостом из комнаты.",
    MAX_TEAMS: "Можно создать максимум 4 команды.",
    MIN_TEAMS: "Должно остаться минимум 2 команды.",
    INVALID_NAME: "Введите корректное имя.",
    FORBIDDEN: "Недостаточно прав для действия.",
  } as Record<string, string>,
};

export type Dictionary = typeof ru;
