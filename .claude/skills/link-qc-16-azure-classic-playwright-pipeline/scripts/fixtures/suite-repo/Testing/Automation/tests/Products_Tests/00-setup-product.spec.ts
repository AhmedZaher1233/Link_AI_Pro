import { test } from '@playwright/test';

test.describe('REQ-1 product fixture', () => {
  test('[TC-00] create the shared product', { tag: ['@setup', '@run:setup-product'] }, async () => {});
});
