
const { createClient } = window.supabase;

const supabaseClient = createClient(
  "https://btgkehhfxncboddetjth.supabase.co",
  "sb_publishable_Qz8eUv8utzIfxtuhE4Ilvw_RWh0e1jj",
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  }
);

window.supabaseClient = supabaseClient;

console.log("JBS SPORTE conectado ao Supabase!");
