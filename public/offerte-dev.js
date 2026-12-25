// Only the development host may send test requests. Never follow a redirect to another CRM.
async function sendOffer(payload) {
  if (location.origin !== 'https://dev.energx.nl') {
    throw new Error('Gebruik dev.energx.nl om een testaanvraag te versturen.');
  }
  const response = await fetch('https://dev-crm.energx.nl/api/v1/offer', {
    method: 'POST',
    redirect: 'error',
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30000),
  });
  const result = await response.json();
  if (response.status !== 201 || !result.offerteId || !result.offerteNummer) {
    const error = new Error('Het CRM heeft de aanvraag niet bevestigd. Controleer je gegevens.');
    error.status = response.status;
    error.errors = result.errors;
    throw error;
  }
  return result;
}
