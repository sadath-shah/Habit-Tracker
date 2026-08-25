/**
 * List of supported IANA timezones for the signup/settings selector.
 * `Intl.supportedValuesOf` is available in all modern evergreen browsers.
 *
 * Some ICU builds still list India's zone under its older alias
 * ("Asia/Calcutta") instead of the current canonical name
 * ("Asia/Kolkata") the assignment calls out by name — so it's added
 * explicitly if the runtime's list doesn't already include it, keeping it
 * always selectable regardless of the browser's bundled timezone data.
 */
export function listTimezones(): string[] {
  const zones =
    typeof Intl.supportedValuesOf === "function"
      ? Intl.supportedValuesOf("timeZone")
      : ["UTC", "Asia/Kolkata", "America/New_York", "Europe/London"];

  if (!zones.includes("Asia/Kolkata")) {
    return [...zones, "Asia/Kolkata"].sort();
  }
  return zones;
}

export function detectBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}
