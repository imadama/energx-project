/* Gedeelde hulpfuncties voor de offerteformulieren (laadpaal, thuisbatterij, airco).
   Het versturen zelf gebeurt door sendOffer() uit het script dat hiervoor wordt geladen. */
(function () {
  /* Prijzen zonder btw, gelijk aan de producten in het CRM (LaadpaalCompleteSeeder).
     Verandert daar een prijs, pas hem dan ook hier aan. */
  const LAADPAAL = {
    btw: 1.21,
    paal: { go: 599, go2: 749, io6pro: 649, io6: 549, solar: 399, sline: 799 },
    installatie: { meterkast: 399, kruipruimte: 489, graafwerk: 699 },
    kabelInbegrepen: 10, kabelPerMeter: 10,
    graafInbegrepen: 5, graafPerMeter: 35,
  };

  const euro = n => '€' + Math.round(n).toLocaleString('nl-NL');

  function laadpaalPrijs({ model, situatie, meters_kabel = 0, graawerk_meters = 0 }) {
    const p = LAADPAAL;
    if (!p.paal[model] || !p.installatie[situatie]) return null;
    const extraKabel = Math.max(0, meters_kabel - p.kabelInbegrepen) * p.kabelPerMeter;
    const extraGraaf = Math.max(0, graawerk_meters - p.graafInbegrepen) * p.graafPerMeter;
    const som = p.paal[model] + p.installatie[situatie] + extraKabel + extraGraaf;
    return Math.round(som * p.btw / 10) * 10;
  }

  function toonRichtprijs(bedrag, uitleg) {
    const el = document.getElementById('richtprijs');
    el.querySelector('.richtprijs-bedrag').textContent = bedrag;
    el.querySelector('.richtprijs-uitleg').textContent = uitleg;
    el.hidden = false;
  }

  /* Stuurt de gekozen planning mee. Het CRM weigert velden die het nog niet kent, voordat er
     iets is opgeslagen. Alleen in dat geval sturen we de aanvraag nog een keer, zonder planning. */
  async function verstuur(payload) {
    const planning = document.querySelector('input[name="planning"]:checked')?.value;
    if (!planning) return sendOffer(payload);
    try {
      return await sendOffer({ ...payload, details: { ...payload.details, planning } });
    } catch (err) {
      const planningOnbekend = err.status === 422 && (err.errors?.details || [])
        .some(m => /Onbekende detailvelden:.*\bplanning\b/.test(m));
      if (!planningOnbekend) throw err;
      return sendOffer(payload);
    }
  }

  window.EnergxOfferte = { euro, laadpaalPrijs, toonRichtprijs, verstuur };
})();
