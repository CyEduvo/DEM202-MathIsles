/* Maths Isles settings (template).
   On GitHub, the deploy workflow fills the two values from the repository secrets SUPABASE_URL and
   SUPABASE_ANON_KEY and saves this as config.js. To run the game on your own computer, copy this file
   to config.js and put your values in. Never put the service_role (secret) key anywhere. */
window.MATHS_ISLES_CONFIG = {
  SUPABASE_URL: '__SUPABASE_URL__',
  SUPABASE_ANON_KEY: '__SUPABASE_ANON_KEY__',   // the publishable (anon) key
  // Student accounts are made from the student ID at the school's domain, like e07260686@eduvoacademy.edu.my.
  // Keep "Confirm email" off in Supabase, so no email is sent when a student signs up.
  STUDENT_EMAIL_DOMAIN: 'eduvoacademy.edu.my'
};
