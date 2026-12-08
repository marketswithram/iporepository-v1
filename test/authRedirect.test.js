import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildLoginRedirectPath,
  getSafeRedirectPath,
  resolveRedirectTarget,
} from '../src/utils/authRedirect.js'

test('buildLoginRedirectPath encodes safe targets and drops unsafe ones', () => {
  assert.equal(
    buildLoginRedirectPath('/user/apply/123'),
    '/login?redirect=%2Fuser%2Fapply%2F123',
  )
  assert.equal(buildLoginRedirectPath('https://evil.com'), '/login')
})

test('getSafeRedirectPath accepts valid relative paths and rejects unsafe or auth paths', () => {
  assert.equal(getSafeRedirectPath('/user/apply/123'), '/user/apply/123')
  assert.equal(getSafeRedirectPath('/ipos/abc?tab=gmp#top'), '/ipos/abc?tab=gmp#top')
  assert.equal(getSafeRedirectPath('https://evil.com'), null)
  assert.equal(getSafeRedirectPath('//evil.com'), null)
  assert.equal(getSafeRedirectPath('/\\evil.com'), null)
  assert.equal(getSafeRedirectPath('/login'), null)
  assert.equal(getSafeRedirectPath('/register?next=/'), null)
  assert.equal(getSafeRedirectPath('/reset-password'), null)
  assert.equal(getSafeRedirectPath(''), null)
  assert.equal(getSafeRedirectPath(null), null)
})

test('resolveRedirectTarget prefers ?redirect= and falls back to location.state.from', () => {
  assert.equal(
    resolveRedirectTarget({
      search: '?redirect=%2Fuser%2Fapply%2Fabc',
      state: { from: { pathname: '/user/history' } },
    }),
    '/user/apply/abc',
  )
  assert.equal(
    resolveRedirectTarget({
      search: '?redirect=https://evil.com',
      state: null,
    }),
    null,
  )
  assert.equal(
    resolveRedirectTarget({
      search: '?redirect=https://evil.com',
      state: { from: { pathname: '/user/history', search: '?page=2', hash: '#top' } },
    }),
    '/user/history?page=2#top',
  )
  assert.equal(
    resolveRedirectTarget({
      search: '',
      state: { from: { pathname: '/user/history', search: '?page=2', hash: '#top' } },
    }),
    '/user/history?page=2#top',
  )
  assert.equal(resolveRedirectTarget({ search: '', state: null }), null)
})
