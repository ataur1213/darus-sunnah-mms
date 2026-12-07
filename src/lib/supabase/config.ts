/**
 * Supabase configuration placeholder for Phase 02 integration.
 * Phase 01 operates strictly on client-side sample state with no live database calls.
 */
export interface SupabaseEnvConfig {
  url: string | undefined;
  anonKey: string | undefined;
  isConfigured: boolean;
}

export function getSupabaseEnvConfig(): SupabaseEnvConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const isConfigured = Boolean(
    url &&
      anonKey &&
      !url.includes('your-project-id') &&
      !anonKey.includes('placeholder')
  );

  return {
    url,
    anonKey,
    isConfigured,
  };
}
