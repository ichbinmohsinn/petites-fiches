/*
 * Staging browser configuration. Replace the project URL and publishable key
 * with production values before a production release.
 * Find the browser publishable key in Supabase: Project Settings → API Keys.
 * The publishable key is intended for browser use. Staging access is
 * controlled by database grants and row-level security.
 * Never paste the "service_role" key into this file.
 */
window.APP_CONFIG = {
  appName: "Petites Fiches",
  supabaseUrl: "https://pbouywbqzbluctaoidio.supabase.co",
  supabaseAnonKey: "sb_publishable_hPFloO2TYh_iHgvtAWEsQQ_VKSNRiEi",
  // Turn on after enabling Google in Supabase → Authentication → Providers.
  googleSignIn: false,
  sharedFeatures: false,
  // Shown on the privacy page.
  contactEmail: "hello@example.com"
};
