import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GENERAL_TOS, MARKETPLACE_TOS, TOS_VERSION, getTermsRuleById } from '../lostnfound-website/src/constants/termsOfService.ts'

test('catalog has stable unique IDs and safely resolves either policy', () => {
  assert.equal(TOS_VERSION, '1.0')
  for (const [rules, prefix, count] of [[GENERAL_TOS, 'TOS', 10], [MARKETPLACE_TOS, 'MKT', 8]] as const) {
    assert.deepEqual(rules.map(rule => rule.id), Array.from({ length: count }, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`))
    for (const rule of rules) {
      assert.ok(rule.title && rule.description)
      assert.equal(getTermsRuleById(rule.id), rule)
    }
  }
  const all = [...GENERAL_TOS, ...MARKETPLACE_TOS]
  assert.equal(new Set(all.map(rule => rule.id)).size, 18)
  assert.deepEqual(all.filter(rule => !rule.enforceable).map(rule => rule.id), ['MKT-01'])
  assert.equal(getTermsRuleById('retired-rule'), undefined)
  assert.equal(getTermsRuleById(''), undefined)
})
