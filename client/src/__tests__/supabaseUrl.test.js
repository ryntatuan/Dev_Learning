import { describe, expect, it } from 'vitest';
import { normalizeSupabaseUrl } from '../config/supabase.js';

describe('normalizeSupabaseUrl', () => {
  it('keeps a bare project URL unchanged', () => {
    expect(normalizeSupabaseUrl('https://abcdefgh.supabase.co')).toBe('https://abcdefgh.supabase.co');
  });

  it('strips the trailing slash and API suffixes that break Supabase client paths', () => {
    expect(normalizeSupabaseUrl('https://abcdefgh.supabase.co/')).toBe('https://abcdefgh.supabase.co');
    expect(normalizeSupabaseUrl('https://abcdefgh.supabase.co/rest/v1')).toBe('https://abcdefgh.supabase.co');
    expect(normalizeSupabaseUrl('https://abcdefgh.supabase.co/rest/v1/')).toBe('https://abcdefgh.supabase.co');
    expect(normalizeSupabaseUrl('https://abcdefgh.supabase.co/auth/v1')).toBe('https://abcdefgh.supabase.co');
  });

  it('trims whitespace and handles empty values', () => {
    expect(normalizeSupabaseUrl('  https://abcdefgh.supabase.co  ')).toBe('https://abcdefgh.supabase.co');
    expect(normalizeSupabaseUrl('')).toBe('');
    expect(normalizeSupabaseUrl(undefined)).toBe('');
  });

  it('preserves a self-hosted subpath base URL', () => {
    expect(normalizeSupabaseUrl('https://example.com/supabase/')).toBe('https://example.com/supabase');
  });
});
