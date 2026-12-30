import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCartKey,
  getCartItemKey,
  removeCartItem,
  updateCartItemQuantity
} from './cartItems.js';

const cart = [
  { id: 'p1', name: 'Product 1', cartKey: buildCartKey('p1') },
  { id: 'p2', name: 'Product 2', cartKey: buildCartKey('p2', '', 'v2') },
  { id: 'p2', name: 'Product 2 variant', cartKey: buildCartKey('p2', '', 'v3') },
  { id: 'p3', name: 'Product 3' }
];

test('removing an item deletes only that cart line', () => {
  const next = removeCartItem(cart, cart[0].cartKey);
  assert.equal(next.length, 3);
  assert.deepEqual(next.map(item => getCartItemKey(item)), [cart[1].cartKey, cart[2].cartKey, 'p3::']);

  const variantRemoved = removeCartItem(next, cart[1].cartKey);
  assert.equal(variantRemoved.length, 2);
  assert.deepEqual(variantRemoved.map(item => item.id), ['p2', 'p3']);
});

test('legacy product-id removal removes only one matching line', () => {
  const next = removeCartItem(cart, 'p2');
  assert.equal(next.length, 3);
  assert.deepEqual(next.map(item => getCartItemKey(item)), [cart[0].cartKey, cart[2].cartKey, 'p3::']);
});

test('removing with an empty or unknown key leaves the cart unchanged', () => {
  assert.equal(removeCartItem(cart, undefined).length, 4);
  assert.equal(removeCartItem(cart, '').length, 4);
  assert.equal(removeCartItem(cart, 'missing').length, 4);
});

test('updating quantity changes only the targeted cart line', () => {
  const next = updateCartItemQuantity(cart, cart[1].cartKey, 4);
  assert.equal(next.length, 4);
  assert.equal(next.find(item => getCartItemKey(item) === cart[1].cartKey).quantity, 4);
  assert.equal(next.find(item => getCartItemKey(item) === cart[2].cartKey).quantity, undefined);
  assert.equal(next.find(item => item.id === 'p3').quantity, undefined);
});

test('updating quantity to zero removes only that line', () => {
  const next = updateCartItemQuantity(cart, cart[2].cartKey, 0);
  assert.equal(next.length, 3);
  assert.equal(next.some(item => getCartItemKey(item) === cart[2].cartKey), false);
  assert.equal(next.some(item => getCartItemKey(item) === cart[1].cartKey), true);
});
