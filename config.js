/*
 * Optional Supabase settings for the browser client.
 * Use a publishable key or a legacy anon key from Project Settings.
 * Database policies in schema.sql control access. Keep privileged keys private.
 */
window.APP_CONFIG = {
  appName: "Petites Fiches",
  supabaseUrl: "https://YOUR-PROJECT-ID.supabase.co",
  supabaseAnonKey: "YOUR-ANON-PUBLIC-KEY",
  // Enable this after configuring the Google provider in Supabase Auth.
  googleSignIn: false,
  // Contact address for the privacy notice.
  contactEmail: "hello@example.com"
};
