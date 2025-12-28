// --------------------------------------
// SUPABASE INIT
// --------------------------------------
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// URL do projeto Supabase
const SUPABASE_URL = "https://qrxrywagjptplycsbjsh.supabase.co";

// Publishable Key do projeto Supabase
const SUPABASE_KEY = "sb_publishable_K6MLYdmhh_m2ZSDEcM20vQ_pGL2HnVg";

// Criar cliente de conexão
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

console.log("🚀 Supabase conectado com sucesso!");
