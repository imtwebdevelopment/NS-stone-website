import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDeliveryQuoteItems, getProductFreeDeliveryThreshold } from './deliveryQuote.js';

test('reads a product threshold only when free delivery is enabled', () => {
  assert.equal(getProductFreeDeliveryThreshold({ freeDeliveryEnabled: false, freeDeliveryMinOrder: 1999 }), null);
  assert.equal(getProductFreeDeliveryThreshold({ freeDeliveryEnabled: true, freeDeliveryMinOrder: 1999 }), 1999);
  assert.equal(getProductFreeDeliveryThreshold({ freeDeliveryEnabled: true, freeDeliveryThreshold: '2500' }), 2500);
  assert.equal(getProductFreeDeliveryThreshold({ freeDeliveryEnabled: true, freeDeliveryMinOrder: '' }), null);
});

test('builds delivery quote items using cart quantity pricing rules', () => {
  const items = buildDeliveryQuoteItems([
    {
      id: 'p1',
      quantity: 10,
      price: 200,
      bestPriceTiers: [{ units: 10, price: 180 }],
      freeDeliveryEnabled: true,
      freeDeliveryMinOrder: 1999
    },
    {
      id: '',
      quantity: 1,
      price: 100
    },
    {
      id: 'p2',
      quantity: 0,
      price: 100
    }
  ]);

  assert.deepEqual(items, [
    {
      productId: 'p1',
      quantity: 10,
      lineTotal: 1800,
      freeDeliveryEnabled: true,
      freeDeliveryMinOrder: 1999
    }
  ]);
});
