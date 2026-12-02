/*
 * Production browser configuration.
 * Find the browser publishable key in Supabase: Project Settings → API Keys.
 * The publishable key is intended for browser use. Account access is
 * controlled by database grants and row-level security.
 * Never paste the "service_role" key into this file.
 */
window.APP_CONFIG = {
  appName: "Petites Fiches",
  supabaseUrl: "https://kwvjhwvayjxyfocqvdjy.supabase.co",
  supabaseAnonKey: "sb_publishable_UJLE6tXIgYI_fVDFm6HXgg_E016ohdy",
  // Turn on after enabling Google in Supabase → Authentication → Providers.
  googleSignIn: false,
  sharedFeatures: false,
  // Shown on the privacy page.
  contactEmail: "hello@example.com"
};
