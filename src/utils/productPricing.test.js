import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDefaultDisplayVariant,
  getProductPricing,
  getVariantPricing
} from './productPricing.js';

test('prefers active priced variants over placeholder base product price', () => {
  const foamRoll = {
    name: 'FOAM ROLL',
    price: 1,
    originalPrice: 1,
    variants: [
      { _id: 'v1', name: '3MM / blue / 1 Roll', price: 2750, originalPrice: 2800, stock: 36, isActive: true },
      { _id: 'v2', name: '3MM / white / 1 Roll', price: 3300, originalPrice: 3500, stock: 36, isActive: true }
    ]
  };

  const pricing = getProductPricing(foamRoll);
  assert.equal(pricing.effectivePrice, 2750);
  assert.equal(pricing.originalPrice, 2800);
  assert.equal(pricing.discountPercent, 2);
  assert.equal(pricing.hasPrice, true);
  assert.equal(pricing.defaultVariant._id, 'v1');
});

test('does not leak base product originalPrice onto a variant without originalPrice', () => {
  const clipsVariant = { name: '2mm', price: 260, originalPrice: null, stock: 46, isActive: true };
  const vp = getVariantPricing(clipsVariant);
  assert.equal(vp.effectivePrice, 260);
  assert.equal(vp.originalPrice, 260);
  assert.equal(vp.discountPercent, null);
});

test('skips out-of-stock variants when choosing default display variant if an in-stock variant exists', () => {
  const product = {
    price: 500,
    variants: [
      { _id: 'v1', name: 'Small', price: 200, stock: 0, isActive: true },
      { _id: 'v2', name: 'Large', price: 450, stock: 10, isActive: true }
    ]
  };
  assert.equal(getDefaultDisplayVariant(product)._id, 'v2');
  assert.equal(getProductPricing(product).effectivePrice, 450);
});
