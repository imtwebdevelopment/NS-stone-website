import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyVariantBestPriceToItem,
  getCartItemPricing,
  getConfiguredBestPrice
} from './productPricing.js';

const product = {
  price: 200,
  bestPriceTiers: [
    { units: 30, price: 160 },
    { units: 10, price: 180 }
  ]
};

test('uses the base price below the lowest configured unit tier', () => {
  assert.deepEqual(getCartItemPricing({ ...product, quantity: 9 }), {
    basePrice: 200,
    unitPrice: 200,
    lineTotal: 1800,
    bestPriceApplied: false,
    appliedTier: null
  });
});

test('applies the matching best price tier as cart quantity increases', () => {
  assert.deepEqual(getCartItemPricing({ ...product, quantity: 10 }), {
    basePrice: 200,
    unitPrice: 180,
    lineTotal: 1800,
    bestPriceApplied: true,
    appliedTier: { units: 10, price: 180 }
  });
  assert.deepEqual(getCartItemPricing({ ...product, quantity: 29 }), {
    basePrice: 200,
    unitPrice: 180,
    lineTotal: 5220,
    bestPriceApplied: true,
    appliedTier: { units: 10, price: 180 }
  });
  assert.deepEqual(getCartItemPricing({ ...product, quantity: 30 }), {
    basePrice: 200,
    unitPrice: 160,
    lineTotal: 4800,
    bestPriceApplied: true,
    appliedTier: { units: 30, price: 160 }
  });
});

test('applies legacy single best price pair and ignores non-discount tiers', () => {
  assert.deepEqual(getCartItemPricing({
    price: 200,
    bestPrice: 185,
    bestPriceUnits: 5,
    quantity: 5
  }), {
    basePrice: 200,
    unitPrice: 185,
    lineTotal: 925,
    bestPriceApplied: true,
    appliedTier: { units: 5, price: 185 }
  });
  assert.equal(getCartItemPricing({
    price: 150,
    bestPriceTiers: [{ units: 10, price: 180 }],
    quantity: 10
  }).unitPrice, 150);
});

test('uses combination-specific best price tiers and falls back to product tiers', () => {
  const product = {
    price: 200,
    bestPriceTiers: [{ units: 10, price: 180 }]
  };
  const variant = {
    price: 500,
    bestPriceTiers: [
      { units: 5, price: 450 },
      { units: 10, price: 400 }
    ]
  };
  assert.equal(getConfiguredBestPrice(product, variant), 400);
  assert.equal(getConfiguredBestPrice(product, { price: 500, bestPriceTiers: [] }), 180);
  const variantItem = applyVariantBestPriceToItem({ ...product, price: 500, quantity: 10 }, variant);
  assert.equal(getCartItemPricing(variantItem).unitPrice, 400);
  const inheritedItem = applyVariantBestPriceToItem(
    { ...product, price: 500, quantity: 10 },
    { price: 500, bestPriceTiers: [] }
  );
  assert.equal(getCartItemPricing(inheritedItem).unitPrice, 180);
});
