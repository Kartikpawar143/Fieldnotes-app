/**
 * The Supabase client expects the bare project URL. Copying the REST endpoint
 * from the dashboard (https://PROJECT.supabase.co/rest/v1/) is a common mistake
 * that silently sends Auth requests to the wrong path, so normalize it here.
 */
export function normalizeSupabaseUrl(value: string): string {
  return value
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/(rest|auth)\/v1$/i, '')
}
