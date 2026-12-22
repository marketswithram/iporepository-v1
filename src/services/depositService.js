import { supabase } from '../lib/supabaseClient'
import { periodBounds, REPORT_PAGE_SIZE } from '../utils/reportPeriod'

async function result(request) {
  const { data, error } = await request
  if (error) throw error
  return data
}

export const myDepositBalance = () => result(supabase.rpc('my_deposit_balance'))
export const canInvest = (id) =>
  result(supabase.rpc('investor_can_apply', { p_investor: id }))
export const depositDashboard = () =>
  result(supabase.rpc('admin_deposit_dashboard'))

export async function getDepositAccount(id) {
  const account = await result(
    supabase
      .from('deposit_accounts')
      .select('member_id,required_amount,balance,revision')
      .eq('member_id', id)
      .maybeSingle(),
  )
  return (
    account ?? { member_id: id, required_amount: null, balance: 0, revision: 0 }
  )
}

export async function restrictedInvestors(ids) {
  if (!ids.length) return new Set()
  const data = await result(
    supabase
      .from('deposit_accounts')
      .select('member_id')
      .in('member_id', ids)
      .eq('balance', 0)
      .not('required_amount', 'is', null),
  )
  return new Set(data.map((row) => row.member_id))
}

export function changeDeposit(account, kind, amount, payment = {}) {
  return result(
    supabase.rpc('admin_change_deposit', {
      p_member: account.member_id,
      p_revision: account.revision,
      p_kind: kind,
      p_amount: amount,
      p_date: payment.date,
      p_method: payment.method || null,
      p_reference: payment.reference,
      p_remarks: payment.remarks,
    }),
  )
}

export function depositHistory(
  { period, search, member, kind, page },
  download = false,
) {
  const { from, until } = periodBounds(period)
  return result(
    supabase.rpc('admin_deposit_history', {
      p_from: from,
      p_until: until,
      p_member: member?.member_id ?? null,
      p_kind: kind || null,
      p_search: search,
      p_offset: download ? 0 : (page - 1) * REPORT_PAGE_SIZE,
      p_export: download,
    }),
  )
}
