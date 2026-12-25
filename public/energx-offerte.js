/* Gedeelde hulpfuncties voor de offerteformulieren (laadpaal, thuisbatterij, airco en warmtepomp).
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

  async function preparePhoto(file) {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    for (const quality of [0.8, 0.6, 0.4, 0.25]) {
      const jpeg = canvas.toDataURL('image/jpeg', quality).split(',')[1];
      if (jpeg && jpeg.length <= 350000) return jpeg;
    }
    throw new Error('Foto te groot');
  }

  const foto = document.getElementById('meterkastFoto');
  const wis = document.getElementById('wisFoto');
  foto?.addEventListener('change', () => { wis.hidden = !foto.files.length; });
  wis?.addEventListener('click', () => {
    foto.value = '';
    wis.hidden = true;
  });

  async function verstuur(payload) {
    const planning = document.querySelector('input[name="planning"]:checked')?.value;
    if (planning) payload.details = { ...payload.details, planning };
    /* Waar de bezoeker vandaan komt, bijvoorbeeld een advertentie met ?utm_source=google.
       Zonder bron vult het CRM zelf "website" in. */
    const bron = new URLSearchParams(window.location?.search).get('utm_source')?.trim().slice(0, 50);
    if (bron) payload.bron = bron;
    if (foto?.files[0]) {
      try {
        payload.fotos = { meterkast: await preparePhoto(foto.files[0]) };
      } catch {
        throw new Error('foto');
      }
    }
    const result = await sendOffer(payload);
    const tip = document.querySelector('#formSuccess .foto-tip');
    if (tip && payload.fotos?.meterkast) tip.hidden = true;
    return result;
  }

  function foutmelding(error) {
    if (error.message === 'foto' || error.errors?.['fotos.meterkast']) {
      return 'De foto kon niet worden verwerkt. Kies een andere foto of verwijder deze.';
    }
    if (error.status === 422) return 'Controleer je gegevens, waaronder je e-mailadres.';
    return 'Aanvraag niet bevestigd. Probeer het opnieuw of mail info@energx.nl.';
  }

  window.EnergxOfferte = { foutmelding, euro, laadpaalPrijs, toonRichtprijs, verstuur, preparePhoto };
})();
