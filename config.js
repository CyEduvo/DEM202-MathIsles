/* Maths Isles settings.
   The two values from your Supabase project (Project Settings > API Keys).
   The publishable (anon) key is safe to put here: the database rules in supabase/setup.sql decide what each person can see.
   Never put the service_role key in this file. */
window.MATHS_ISLES_CONFIG = {
  SUPABASE_URL: 'https://zpwnpnsujjnedzgxduaj.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_6BbofRfA4WKU7EIaOgVYVw_jTaeCHNf',   // the publishable (anon) key
  // Student accounts are made from the student ID, like DEM001@students.example.com.
  // No email is ever sent to this address. Change it only if Supabase refuses sign-ups.
  STUDENT_EMAIL_DOMAIN: 'students.example.com'
};
