export const depositActions = {
  RECEIVE: 'Payment received',
  REFUND: 'Refund processed',
  REQUIRE: 'Required amount set',
  EXEMPT: 'Exempted',
  OVERRIDE: 'Admin IPO override',
}

function quote(value) {
  const text = String(value ?? '')
  const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function depositCsv(rows) {
  return [
    [
      'Date',
      'Member',
      'Username',
      'Action',
      'Amount (INR)',
      'Required (INR)',
      'Balance after entry (INR)',
      'Method',
      'Reference',
      'Remarks',
      'Admin',
      'Recorded at',
      'Entry ID',
      'IPO ID',
      'Participation ID',
    ],
    ...rows.map((e) => [
      e.event_date,
      e.full_name,
      e.username,
      depositActions[e.kind],
      e.amount,
      e.required_amount,
      e.balance,
      e.method,
      e.reference,
      e.remarks,
      e.actor,
      e.recorded_at,
      e.id,
      e.ipo_id,
      e.participation_id,
    ]),
  ]
    .map((row) => row.map(quote).join(','))
    .join('\r\n')
}
