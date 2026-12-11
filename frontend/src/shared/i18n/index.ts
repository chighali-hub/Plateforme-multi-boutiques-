export {
  changeLanguage,
  currentLanguage,
  i18n,
  type NamespaceLoader,
  registerNamespaceLoaders,
  setMissingKeyListener,
  SHARED_NAMESPACES,
  sharedResources,
} from "./i18n";
export {
  applyDocumentLanguage,
  DEFAULT_LANGUAGE,
  detectBrowserLanguage,
  detectLanguage,
  directionOf,
  isLanguage,
  type Language,
  LANGUAGE_STORAGE_KEY,
  readStoredLanguage,
  storeLanguage,
  SUPPORTED_LANGUAGES,
} from "./language";
export { useLanguage } from "./useLanguage";
