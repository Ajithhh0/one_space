/** Common currencies offered in the currency picker. Extend as needed. */
export const CURRENCIES = [
  { code: "USD", label: "US Dollar" },
  { code: "EUR", label: "Euro" },
  { code: "GBP", label: "British Pound" },
  { code: "QAR", label: "Qatari Riyals" },
  { code: "INR", label: "Indian Rupee" },
  { code: "JPY", label: "Japanese Yen" },
  { code: "CNY", label: "Chinese Yuan" },
  { code: "AUD", label: "Australian Dollar" },
  { code: "CAD", label: "Canadian Dollar" },
  { code: "CHF", label: "Swiss Franc" },
  { code: "SGD", label: "Singapore Dollar" },
  { code: "HKD", label: "Hong Kong Dollar" },
  { code: "NZD", label: "New Zealand Dollar" },
  { code: "SEK", label: "Swedish Krona" },
  { code: "NOK", label: "Norwegian Krone" },
  { code: "DKK", label: "Danish Krone" },
  { code: "ZAR", label: "South African Rand" },
  { code: "BRL", label: "Brazilian Real" },
  { code: "MXN", label: "Mexican Peso" },
  { code: "AED", label: "UAE Dirham" },
  { code: "SAR", label: "Saudi Riyal" },
  { code: "RUB", label: "Russian Ruble" },
  { code: "KRW", label: "South Korean Won" },
  { code: "TRY", label: "Turkish Lira" },
  { code: "PLN", label: "Polish Zloty" },
  { code: "THB", label: "Thai Baht" },
  { code: "IDR", label: "Indonesian Rupiah" },
  { code: "MYR", label: "Malaysian Ringgit" },
  { code: "PHP", label: "Philippine Peso" },
  { code: "VND", label: "Vietnamese Dong" },
  { code: "PKR", label: "Pakistani Rupee" },
  { code: "BDT", label: "Bangladeshi Taka" },
  { code: "EGP", label: "Egyptian Pound" },
  { code: "NGN", label: "Nigerian Naira" },
  { code: "ILS", label: "Israeli Shekel" },
  { code: "CZK", label: "Czech Koruna" },
  { code: "HUF", label: "Hungarian Forint" },
  { code: "RON", label: "Romanian Leu" },
  { code: "CLP", label: "Chilean Peso" },
  { code: "COP", label: "Colombian Peso" },
  { code: "ARS", label: "Argentine Peso" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];
export const CURRENCY_CODES = CURRENCIES.map((c) => c.code);
export const DEFAULT_CURRENCY: CurrencyCode = "USD";

export function isSupportedCurrency(code: string): code is CurrencyCode {
  return (CURRENCY_CODES as string[]).includes(code);
}

/**
 * ISO 3166-1 alpha-2 country code -> currency code, for mapping a
 * browser-geolocation result to a sensible default currency. Not
 * exhaustive — countries outside this map fall back to USD.
 */
const COUNTRY_TO_CURRENCY: Record<string, CurrencyCode> = {
  US: "USD",
  GB: "GBP",
  QA: "QAR",
  IN: "INR",
  JP: "JPY",
  CN: "CNY",
  AU: "AUD",
  CA: "CAD",
  CH: "CHF",
  SG: "SGD",
  HK: "HKD",
  NZ: "NZD",
  SE: "SEK",
  NO: "NOK",
  DK: "DKK",
  ZA: "ZAR",
  BR: "BRL",
  MX: "MXN",
  AE: "AED",
  SA: "SAR",
  RU: "RUB",
  KR: "KRW",
  TR: "TRY",
  PL: "PLN",
  TH: "THB",
  ID: "IDR",
  MY: "MYR",
  PH: "PHP",
  VN: "VND",
  PK: "PKR",
  BD: "BDT",
  EG: "EGP",
  NG: "NGN",
  IL: "ILS",
  CZ: "CZK",
  HU: "HUF",
  RO: "RON",
  CL: "CLP",
  CO: "COP",
  AR: "ARS",
  // Eurozone
  AT: "EUR",
  BE: "EUR",
  CY: "EUR",
  DE: "EUR",
  EE: "EUR",
  ES: "EUR",
  FI: "EUR",
  FR: "EUR",
  GR: "EUR",
  HR: "EUR",
  IE: "EUR",
  IT: "EUR",
  LT: "EUR",
  LU: "EUR",
  LV: "EUR",
  MT: "EUR",
  NL: "EUR",
  PT: "EUR",
  SI: "EUR",
  SK: "EUR",
};

export function currencyForCountry(countryCode: string | undefined | null): CurrencyCode {
  if (!countryCode) return DEFAULT_CURRENCY;
  return COUNTRY_TO_CURRENCY[countryCode.toUpperCase()] ?? DEFAULT_CURRENCY;
}
