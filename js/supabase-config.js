const SUPABASE_URL = "https://agmorsqbmcyqlotqtlan.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_w9zu70h0feVOKzJlUv98RA_hGy3dPmX";

const clienteSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLIC_KEY
);
