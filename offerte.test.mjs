import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const src = readFileSync('public/offerte.js', 'utf8')
function request(status, data) {
  const fetch = async (url, opts) => {
    assert.equal(url, '/api/offerte')
    assert.equal(opts.redirect, 'error')
    assert.equal(opts.method, 'POST')
    assert.equal(opts.headers['X-Api-Key'], undefined)
    return { status, json: async () => data }
  }
  return runInNewContext(src + '\nsendOffer({offerTemplateId:"warmtepomp"})', { fetch, AbortSignal })
}
test('Only show success for a created CRM offer with ID and number', async () => {
  const record = { offerteId: 1, offerteNummer: 'TEST' }
  assert.equal(await request(201, record), record)
  for (const [status, response] of [[201, {}], [200,record], [401,{}], [422,{}], [500,{}]]) {
    await assert.rejects(request(status, response), /niet bevestigd/)
  }
})
test('All forms use the same local endpoint without embedded keys', () => {
  for (const product of ['warmtepomp','airco','thuisbatterij','laadpaal']) {
    const html = readFileSync('energx-' + product + '.html','utf8')
    assert.match(html, /src="\/offerte.js"/)
    assert.match(html, /await EnergxOfferte\.verstuur\(/)
    assert.doesNotMatch(html + src, /crm\.energx\.nl|X-Api-Key|enx_[a-z0-9]{20,}/i)
  }
})
test('Keep status and CRM field errors for validation responses', async () => {
  const errors = { 'details.planning': ['Ongeldige planning'] }
  await assert.rejects(request(422, {errors}), e => e.status === 422 && e.errors === errors)
})
test('Keep all four planning values and never retry without the selected answer', async () => {
  for (const value of ['zo_snel_mogelijk','binnen_3_maanden','later_dit_jaar','orienteren']) {
    const calls = []
    const window = {}
    const document = { getElementById: () => null, querySelector: () => ({value}) }
    const sendOffer = async payload => {
      calls.push(payload)
      throw Object.assign(new Error(), { status: 422, errors: {details:['Onbekende detailvelden: planning']} })
    }
    runInNewContext(readFileSync('public/energx-offerte.js','utf8'), {window,document,sendOffer,URLSearchParams})
    await assert.rejects(window.EnergxOfferte.verstuur({details:{}}))
    assert.equal(calls.length, 1)
    assert.equal(calls[0].details.planning, value)
  }
})
test('Send the ad source from the page address, and nothing without one', async () => {
  for (const [search, bron] of [['?utm_source=google', 'google'], ['', undefined], ['?utm_source=' + 'x'.repeat(80), 'x'.repeat(50)]]) {
    let sent
    const window = { location: { search } }
    const document = { getElementById: () => null, querySelector: () => null }
    const sendOffer = async payload => { sent = payload; return {} }
    runInNewContext(readFileSync('public/energx-offerte.js','utf8'), {window,document,sendOffer,URLSearchParams})
    await window.EnergxOfferte.verstuur({details:{}})
    assert.equal(sent.bron, bron)
  }
})
