const SUPABASE_URL = "";
const SUPABASE_ANON_KEY = "";
const SUPABASE_TABLE = "app_state";
const SUPABASE_RECORD_ID = "sitio-sao-bento";

window.SaoBentoDatabase = {
  enabled: Boolean(SUPABASE_URL && SUPABASE_ANON_KEY),

  async load() {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${SUPABASE_RECORD_ID}&select=data`, {
      headers: supabaseHeaders()
    });

    if (!response.ok) return null;
    const rows = await response.json();
    return rows[0]?.data || null;
  },

  async save(data) {
    await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
      method: "POST",
      headers: {
        ...supabaseHeaders(),
        Prefer: "resolution=merge-duplicates"
      },
      body: JSON.stringify({
        id: SUPABASE_RECORD_ID,
        data,
        updated_at: new Date().toISOString()
      })
    });
  }
};

function supabaseHeaders() {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json"
  };
}
