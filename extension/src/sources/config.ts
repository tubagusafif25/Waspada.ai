declare const __STORE__: boolean;
declare const __TEST__: boolean;
declare const __TRUSTPOSITIF__: boolean;

/** The product name, in one place. */
export const NAME = "JanganAsalKlik";

/** Where people report wrong results. Public, and needs a GitHub account. */
export const ISSUES = "https://github.com/tubagusafif25/Waspada.ai/issues";
/** Public contact address. While empty, the email button stays hidden. Add it to docs/privasi.html too. */
export const CONTACT_EMAIL = "";

/** Store build: OpenPhish allows personal use only, so it stays out until they give written permission. */
export const STORE = __STORE__;
export const TEST = __TEST__;
/** Komdigi's list has no published terms, so the store build leaves it out until they answer. */
export const TRUSTPOSITIF = __TRUSTPOSITIF__;

export interface Settings {
  consentAt: string | null;
  auto: boolean;
  fullPage: boolean;
  trustpositif: boolean;
  openphish: boolean;
  /** The user's own Google API keys. Empty = source is off. */
  safebrowsingKey: string;
  webriskKey: string;
}

export const DEFAULTS: Settings = {
  consentAt: null,
  auto: true,
  fullPage: true,
  trustpositif: TRUSTPOSITIF,
  openphish: !STORE,
  safebrowsingKey: "",
  webriskKey: "",
};

export async function getSettings(): Promise<Settings> {
  const { settings } = await chrome.storage.local.get("settings");
  return { ...DEFAULTS, ...(settings as Partial<Settings> | undefined) };
}

export async function setSettings(patch: Partial<Settings>): Promise<void> {
  await chrome.storage.local.set({ settings: { ...(await getSettings()), ...patch } });
}

export const ORIGINS = ["http://*/*", "https://*/*"];

export const hasAccess = () => chrome.permissions.contains({ origins: ORIGINS });
