import { test } from '@playwright/test';

test.describe('REQ-1 products', () => {
  test('[TC-01] open Products', { tag: ['@positive', '@smoke', '@run:parallel'] }, async () => {});
  test('[TC-02] edit the stock of a product', { tag: ['@positive', '@run:serial-stock'] }, async () => {});
});
