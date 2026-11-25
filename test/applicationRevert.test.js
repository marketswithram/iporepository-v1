import test from 'node:test'
import assert from 'node:assert/strict'
import { getRevertBlockReason, getReapplyWarning, canUserCancel } from '../src/utils/applicationRevert.js'

const ALL = ['DRAFT', 'OPEN', 'CLOSED', 'PROCESSING', 'COMPLETED', 'CANCELLED']

test('R1: admin can revert while the IPO is Open, Closed or Processing', () => {
    for (const s of ['OPEN', 'CLOSED', 'PROCESSING']) assert.equal(getRevertBlockReason(s), '', s)
})

test('R2: admin cannot revert once the IPO is Completed or Cancelled, and is told why', () => {
    assert.match(getRevertBlockReason('COMPLETED'), /settlement is already published/i)
    assert.match(getRevertBlockReason('CANCELLED'), /cancelled/i)
})

test('R3: no warning when the IPO is Open (the user can re-apply straight away)', () => {
    assert.equal(getReapplyWarning('OPEN'), '')
})

test('R4: warning names the current status when the user cannot re-apply yet', () => {
    assert.match(getReapplyWarning('CLOSED'), /This IPO is Closed/)
    assert.match(getReapplyWarning('PROCESSING'), /This IPO is Processing/)
    assert.match(getReapplyWarning('PROCESSING'), /set the status back to Open/i)
})

test('R5: a user can cancel only while the IPO is Open', () => {
    for (const s of ALL) assert.equal(canUserCancel(s), s === 'OPEN', s)
})

test('R6: the helpers agree with each other - every status the admin may revert in and the user cannot cancel in gets a warning', () => {
    for (const s of ALL) {
        const adminCan = getRevertBlockReason(s) === ''
        if (adminCan && !canUserCancel(s)) assert.notEqual(getReapplyWarning(s), '', s)
    }
})


