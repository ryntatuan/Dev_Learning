import { describe, expect, it } from 'vitest';
import { courseAssetUrl, registryUrl } from '../config/assetUrl.js';

describe('assetUrl helpers', () => {
  it('resolves course assets cleanly under /courses/<courseId>/', () => {
    expect(courseAssetUrl('js-30-days', 'course.json')).toBe('/courses/js-30-days/course.json');
    expect(courseAssetUrl('js-30-days', './images/day_1.png')).toBe('/courses/js-30-days/images/day_1.png');
    expect(courseAssetUrl('bapm-knowledge', '/units/AGILE-UNIT-1.json')).toBe('/courses/bapm-knowledge/units/AGILE-UNIT-1.json');
  });

  it('resolves registry.json under /courses/', () => {
    expect(registryUrl()).toBe('/courses/registry.json');
  });
});
