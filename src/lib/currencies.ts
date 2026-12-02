export type CurrencyCode =
  | "UAH"
  | "USD"
  | "EUR"
  | "GBP"
  | "PLN"
  | "KZT"
  | "CAD"
  | "AUD"
  | "CHF"
  | "CNY"
  | "JPY"
  | "KRW"
  | "INR"
  | "SGD"
  | "TRY"
  | "BRL";

export type CurrencyLang = "ru" | "uk" | "en" | "zh" | "fr" | "es" | "de";

export type CurrencyMeta = {
  code: CurrencyCode;
  symbol: string;
  names: Record<CurrencyLang, string>;
};

export const CURRENCIES: readonly CurrencyMeta[] = [
  {
    code: "UAH",
    symbol: "₴",
    names: {
      ru: "Гривна",
      uk: "Гривня",
      en: "Ukrainian Hryvnia",
      zh: "乌克兰格里夫纳",
      fr: "Hryvnia",
      es: "Grivna",
      de: "Hrywnja",
    },
  },
  {
    code: "USD",
    symbol: "$",
    names: {
      ru: "Доллар США",
      uk: "Долар США",
      en: "US Dollar",
      zh: "美元",
      fr: "Dollar US",
      es: "Dólar estadounidense",
      de: "US-Dollar",
    },
  },
  {
    code: "EUR",
    symbol: "€",
    names: {
      ru: "Евро",
      uk: "Євро",
      en: "Euro",
      zh: "欧元",
      fr: "Euro",
      es: "Euro",
      de: "Euro",
    },
  },
  {
    code: "GBP",
    symbol: "£",
    names: {
      ru: "Фунт стерлингов",
      uk: "Фунт стерлінгів",
      en: "British Pound",
      zh: "英镑",
      fr: "Livre sterling",
      es: "Libra esterlina",
      de: "Britisches Pfund",
    },
  },
  {
    code: "PLN",
    symbol: "zł",
    names: {
      ru: "Польский злотый",
      uk: "Польський злотий",
      en: "Polish Zloty",
      zh: "波兰兹罗提",
      fr: "Zloty polonais",
      es: "Złoty polaco",
      de: "Polnischer Złoty",
    },
  },
  {
    code: "KZT",
    symbol: "₸",
    names: {
      ru: "Казахстанский тенге",
      uk: "Казахстанський тенге",
      en: "Kazakhstani Tenge",
      zh: "哈萨克斯坦坚戈",
      fr: "Tenge kazakh",
      es: "Tenge kazajo",
      de: "Kasachischer Tenge",
    },
  },
  {
    code: "CAD",
    symbol: "C$",
    names: {
      ru: "Канадский доллар",
      uk: "Канадський долар",
      en: "Canadian Dollar",
      zh: "加元",
      fr: "Dollar canadien",
      es: "Dólar canadiense",
      de: "Kanadischer Dollar",
    },
  },
  {
    code: "AUD",
    symbol: "A$",
    names: {
      ru: "Австралийский доллар",
      uk: "Австралійський долар",
      en: "Australian Dollar",
      zh: "澳元",
      fr: "Dollar australien",
      es: "Dólar australiano",
      de: "Australischer Dollar",
    },
  },
  {
    code: "CHF",
    symbol: "CHF",
    names: {
      ru: "Швейцарский франк",
      uk: "Швейцарський франк",
      en: "Swiss Franc",
      zh: "瑞士法郎",
      fr: "Franc suisse",
      es: "Franco suizo",
      de: "Schweizer Franken",
    },
  },
  {
    code: "CNY",
    symbol: "CN¥",
    names: {
      ru: "Китайский юань",
      uk: "Китайський юань",
      en: "Chinese Yuan",
      zh: "人民币",
      fr: "Yuan chinois",
      es: "Yuan chino",
      de: "Chinesischer Yuan",
    },
  },
  {
    code: "JPY",
    symbol: "¥",
    names: {
      ru: "Японская иена",
      uk: "Японська єна",
      en: "Japanese Yen",
      zh: "日元",
      fr: "Yen japonais",
      es: "Yen japonés",
      de: "Japanischer Yen",
    },
  },
  {
    code: "KRW",
    symbol: "₩",
    names: {
      ru: "Южнокорейская вона",
      uk: "Південнокорейська вона",
      en: "South Korean Won",
      zh: "韩元",
      fr: "Won sud-coréen",
      es: "Won surcoreano",
      de: "Südkoreanischer Won",
    },
  },
  {
    code: "INR",
    symbol: "₹",
    names: {
      ru: "Индийская рупия",
      uk: "Індійська рупія",
      en: "Indian Rupee",
      zh: "印度卢比",
      fr: "Roupie indienne",
      es: "Rupia india",
      de: "Indische Rupie",
    },
  },
  {
    code: "SGD",
    symbol: "S$",
    names: {
      ru: "Сингапурский доллар",
      uk: "Сінгапурський долар",
      en: "Singapore Dollar",
      zh: "新加坡元",
      fr: "Dollar de Singapour",
      es: "Dólar de Singapur",
      de: "Singapur-Dollar",
    },
  },
  {
    code: "TRY",
    symbol: "₺",
    names: {
      ru: "Турецкая лира",
      uk: "Турецька ліра",
      en: "Turkish Lira",
      zh: "土耳其里拉",
      fr: "Lire turque",
      es: "Lira turca",
      de: "Türkische Lira",
    },
  },
  {
    code: "BRL",
    symbol: "R$",
    names: {
      ru: "Бразильский реал",
      uk: "Бразильський реал",
      en: "Brazilian Real",
      zh: "巴西雷亚尔",
      fr: "Réal brésilien",
      es: "Real brasileño",
      de: "Brasilianischer Real",
    },
  },
] as const;

export const CURRENCY_SYMBOL: Record<CurrencyCode, string> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c.symbol]),
) as Record<CurrencyCode, string>;

const CURRENCY_MAP = new Map<string, CurrencyMeta>(CURRENCIES.map((c) => [c.code, c]));

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && CURRENCY_MAP.has(value);
}

export function resolveCurrencyCode(value: unknown, fallback: CurrencyCode = "UAH"): CurrencyCode {
  if (typeof value === "string") {
    const upper = value.trim().toUpperCase();
    if (CURRENCY_MAP.has(upper)) return upper as CurrencyCode;
  }
  return fallback;
}

export function currencySymbol(value: unknown): string {
  if (typeof value === "string") {
    const upper = value.trim().toUpperCase();
    const hit = CURRENCY_MAP.get(upper);
    if (hit) return hit.symbol;
    if (upper.length >= 1 && upper.length <= 5) return upper;
  }
  return CURRENCY_SYMBOL.UAH;
}

export function currencyName(code: CurrencyCode, lang: string): string {
  const meta = CURRENCY_MAP.get(code);
  if (!meta) return code;
  const key = lang in meta.names ? (lang as CurrencyLang) : "en";
  return meta.names[key];
}
