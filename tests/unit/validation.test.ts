import { describe, it, expect } from 'vitest';
import { isValidUrl, normalizeUrl } from '../../src/lib/utils';

describe('utils validation', () => {
  it('validates HTTP and HTTPS URLs', () => {
    expect(isValidUrl('https://google.com')).toBe(true);
    expect(isValidUrl('javascript:alert(1)')).toBe(false);
  });

  it('normalizes URL string', () => {
    expect(normalizeUrl('https://YouTube.com/watch?v=ABC#comments')).toBe('youtube.com/watch?v=ABC');
    expect(normalizeUrl('https://example.com/path/')).toBe('example.com/path');
    expect(normalizeUrl('https://example.com:443/')).toBe('example.com/');
  });
});
