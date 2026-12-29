/**
 * Verbindung zum Supabase-Projekt. Beide Werte sind öffentlich, der Schutz liegt in den Regeln der Datenbank.
 * Hier darf nie ein Schlüssel stehen, der mit "sb_secret_" beginnt oder "service_role" heißt.
 */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || ''
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY || ''
