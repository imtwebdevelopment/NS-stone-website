import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SEO,
  buildProductSeoMeta,
  generateSeoKeywords,
  applyDocumentSeo
} from './seo.js';

test('buildProductSeoMeta uses saved product seoKeywords when present', () => {
  const meta = buildProductSeoMeta({
    name: 'FOAM ROLL',
    brand: 'Dr. Fixit',
    categoryName: 'Floor Covering Materials',
    shortDescription: 'Protective floor foam roll for tiles and marble.',
    seoKeywords: 'foam roll, floor protection roll, ns stone chemicals'
  });

  assert.equal(meta.title, 'FOAM ROLL | NS Stone Chemicals');
  assert.equal(meta.keywords, 'foam roll, floor protection roll, ns stone chemicals');
  assert.equal(meta.description, 'Protective floor foam roll for tiles and marble.');
});

test('buildProductSeoMeta auto-generates keywords fallback when seoKeywords is blank', () => {
  const meta = buildProductSeoMeta({
    name: 'Tile Adhesive Gold',
    categoryName: 'Tile Adhesives',
    seoKeywords: ''
  });

  assert.ok(meta.keywords.includes('Tile Adhesive Gold'));
  assert.ok(meta.keywords.includes('Tile Adhesives'));
  assert.ok(meta.keywords.includes('NS Stone Chemicals'));
});

test('generateSeoKeywords returns empty string when name is missing', () => {
  assert.equal(generateSeoKeywords({ name: '' }), '');
});

test('applyDocumentSeo updates title, description, and keywords meta tags', () => {
  const metaTags = new Map();
  const fakeDoc = {
    title: '',
    head: {
      appendChild(node) {
        metaTags.set(node.name, node);
      }
    },
    querySelector(selector) {
      const match = /meta\[name="([^"]+)"\]/.exec(selector);
      return match ? metaTags.get(match[1]) || null : null;
    },
    createElement() {
      return {
        name: '',
        content: '',
        setAttribute(attr, val) {
          this[attr] = val;
        }
      };
    }
  };

  applyDocumentSeo({
    title: 'Epoxy Grout | NS Stone Chemicals',
    description: 'High strength epoxy grout',
    keywords: 'epoxy grout, tile grout, NS Stone Chemicals'
  }, fakeDoc);

  assert.equal(fakeDoc.title, 'Epoxy Grout | NS Stone Chemicals');
  assert.equal(metaTags.get('description')?.content, 'High strength epoxy grout');
  assert.equal(metaTags.get('keywords')?.content, 'epoxy grout, tile grout, NS Stone Chemicals');

  applyDocumentSeo(DEFAULT_SEO, fakeDoc);
  assert.equal(fakeDoc.title, DEFAULT_SEO.title);
});
