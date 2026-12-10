import enTranslations from '@/locales/en.json' with { type: 'json' };
import zhTranslations from '@/locales/zh.json' with { type: 'json' };

// Derive the key type from the English locale so the two cannot drift apart.
export type TKey = keyof typeof enTranslations;

const translationsMap = {
  en: enTranslations,
  zh: zhTranslations
};

let translations: Record<string, string> = translationsMap.en;

/**
 * Loads the translation for the given language.
 * Falls back to English if the specified language is not found.
 * @param lang The language code (e.g., 'en', 'zh').
 */
export function loadTranslations(lang: string): void {
  translations = translationsMap[lang as keyof typeof translationsMap] || translationsMap.en;
}

/**
 * Gets the translation for a given key and replaces placeholders.
 * @param key The translation key.
 * @param params An object with values for placeholder replacement.
 * @returns The translated and formatted string.
 */
export function t(key: TKey, params: Record<string, string> = {}): string {
  let text: string = translations[key] ?? key;
  for (const [param, value] of Object.entries(params)) {
    text = text.split(`{${param}}`).join(value);
  }
  return text;
}
