// De server kiest het CRM. De sleutel blijft buiten de browser.
async function sendOffer(payload) {
  const response = await fetch('/api/offerte', {
    method: 'POST',
    redirect: 'error',
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30000),
  });
  const result = await response.json().catch(() => ({}));
  if (response.status !== 201 || !result?.offerteId || !result.offerteNummer) {
    const error = new Error('Het CRM heeft de aanvraag niet bevestigd. Controleer je gegevens.');
    error.status = response.status;
    error.errors = result?.errors;
    throw error;
  }
  return result;
}
