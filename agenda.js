(() => {
    'use strict'; const $ = id => document.getElementById(id), cfg = window.AGENDA_CONFIG, cacheKey = 'agenda-tablette-events-v1'; let accessToken = '', expiresAt = 0, tokenClient = null, busy = false, lastDate = ''; const demo = [{ offset: 0, time: '10:00', title: 'Marie vient préparer le déjeuner' }, { offset: 0, time: '14:30', title: 'Rendez-vous chez le médecin' }, { offset: 0, time: '18:30', title: 'Jean passe nous voir' }, { offset: 1, time: '08:00', title: 'Sortir les poubelles' }, { offset: 1, time: '15:00', title: 'Anniversaire de Paul' }]; function status(s) { $('status').textContent = s } function dayKey(d) { return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-') } function classify(title) { return /anniversaire|anniv/i.test(title) ? 'birthday' : /poubelle|rappel|médicament/i.test(title) ? 'reminder' : /course|hyperu|champeaud/i.test(title) ? 'shop' : '' } function icon(kind) { return kind === 'birthday' ? '🎁' : kind === 'reminder' ? '🔔' : kind === 'shop' ? '🛒' : '📅' }
    function normalize(raw)
    {
        return raw.filter(e => e.status !== 'cancelled' && e.start).map(e => {
            const allDay = !!e.start.date; const start = allDay ? e.start.date : e.start.dateTime; if (!start) return null; const d = allDay ? null : new Date(start); if (d && Number.isNaN(d.getTime())) return null; const title = e.summary || 'Sans titre';
            return {
                id: e.id,
                date: allDay ? start.slice(0, 10) : dayKey(d),
                time: allDay ? 'Toute la journée' :
                    new Intl.DateTimeFormat('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit'
                    }).format(d),
                sort: allDay ? '00:00' : d.toISOString(),
                startMs: allDay ? null : d.getTime(),
                title,
                kind: classify(title)
            };
        }).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date) || a.sort.localeCompare(b.sort))
    } function card(target, e) { const node = document.createElement('article'); node.className = 'event ' + e.kind; const ico = document.createElement('div'); ico.className = 'icon'; ico.textContent = icon(e.kind); const wrap = document.createElement('div'), time = document.createElement('div'), title = document.createElement('div'); time.className = 'event-time'; time.textContent = e.time; title.className = 'event-title'; title.textContent = e.title; wrap.append(time, title); node.append(ico, wrap); target.append(node) } let events = null; function render() { const now = new Date(), tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), today = dayKey(now), next = dayKey(tom); $('todayDate').textContent = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }).format(now).replace(/\./g, '');; for (const [id, key] of [['todayEvents', today], ['tomorrowEvents', next]]) { const target = $(id); target.replaceChildren(); const list = events === null ? demo.filter(e => e.offset === (key === today ? 0 : 1)).map(e => ({ ...e, kind: classify(e.title) })) : events.filter(e => e.date === key); if (!list.length) { const empty = document.createElement('div'); empty.className = 'empty'; empty.textContent = 'Aucun événement prévu'; target.append(empty) } else list.forEach(e => card(target, e)) } lastDate = today } function loadCache() { try { const raw = JSON.parse(localStorage.getItem(cacheKey)); if (raw && Array.isArray(raw.events)) { events = raw.events; $('updated').textContent = 'Dernière synchro : ' + new Date(raw.saved).toLocaleString('fr-FR'); status('Google non connecté') } } catch (e) { status('Cache indisponible') } } function saveCache() { try { localStorage.setItem(cacheKey, JSON.stringify({ events, saved: Date.now() })) } catch (e) { status('Agenda chargé · stockage local indisponible') } } function initClient() { if (tokenClient) return true; if (!cfg.clientId || cfg.clientId.startsWith('REMPLACER')) { status('Configurer le Client ID Google dans config.js'); return false } if (!window.google?.accounts?.oauth2) { status('Service de connexion Google indisponible (Internet requis)'); return false } tokenClient = google.accounts.oauth2.initTokenClient({ client_id: cfg.clientId, scope: 'https://www.googleapis.com/auth/calendar.readonly', callback: async r => { if (r.error || !r.access_token) { status('Autorisation Google refusée ou interrompue'); return } accessToken = r.access_token; expiresAt = Date.now() + (Number(r.expires_in) || 3500) * 1000; $('disconnect').hidden = false; $('connect').textContent = 'Reconnecter Google'; await refresh() } }); return true } function connect() { if (!initClient()) return; tokenClient.requestAccessToken({ prompt: '' }) } async function refresh() { if (busy) return; if (!accessToken || Date.now() > expiresAt - 60000) { status('Google non connecté'); return } busy = true; status('Synchronisation en cours…'); try { const now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate()), end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2), all = []; let page = ''; do { const u = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events'); u.searchParams.set('timeMin', start.toISOString()); u.searchParams.set('timeMax', end.toISOString()); u.searchParams.set('singleEvents', 'true'); u.searchParams.set('orderBy', 'startTime'); u.searchParams.set('maxResults', '250'); if (page) u.searchParams.set('pageToken', page); const response = await fetch(u, { headers: { Authorization: 'Bearer ' + accessToken }, cache: 'no-store' }); if (response.status === 401) { accessToken = ''; throw new Error('Session expirée : reconnectez Google') } if (!response.ok) throw new Error('Erreur Google Agenda (' + response.status + ')'); const data = await response.json(); all.push(...(data.items || [])); page = data.nextPageToken || '' } while (page && all.length < 2500); events = normalize(all); saveCache(); render(); status('Agenda synchronisé'); $('updated').textContent = 'Mis à jour à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) } catch (e) { status(e.message + ' · derniers événements conservés') } finally { busy = false } } function disconnect() { if (accessToken && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(accessToken, () => { }); accessToken = ''; expiresAt = 0; tokenClient = null; events = null; try { localStorage.removeItem(cacheKey) } catch (e) { } $('disconnect').hidden = true; $('connect').textContent = 'Connecter Google'; $('updated').textContent = ''; status('Google non connecté'); render() } $('connect').addEventListener('click', connect); $('refresh').addEventListener('click', refresh); $('disconnect').addEventListener('click', disconnect); loadCache(); render(); setInterval(() => { if (dayKey(new Date()) !== lastDate) render() }, 30000); setInterval(() => { if (accessToken && Date.now() < expiresAt - 60000) refresh(); else if (accessToken) status('Session expirée : reconnectez Google') }, Math.max(1, Number(cfg.refreshMinutes) || 5) * 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden && accessToken) refresh() }); if (events === null) status('Google non connecté')
    // ==========================================
    // ALARMES DES RENDEZ-VOUS
    // ==========================================

    let audioContext = null;
    let alarmesDeclenchees = new Set();

    const CLE_ALARMES = 'AgendaTablette_Alarmes';

    // Charger les alarmes déjà déclenchées
    try {
        alarmesDeclenchees = new Set(
            JSON.parse(localStorage.getItem(CLE_ALARMES) || '[]')
        );
    } catch (e) {
        alarmesDeclenchees = new Set();
    }

    // Initialiser le son après une action utilisateur
    async function activerSon() {

        try {

            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) {
                mettreAJourStatutAlarme('bloque');
                return;
            }

            audioContext = audioContext ||
                new AudioContextClass();

            await audioContext.resume();

            if (audioContext.state === 'running') {
                mettreAJourStatutAlarme('active');
            } else {
                mettreAJourStatutAlarme('bloque');
            }

        } catch (erreur) {

            console.error("Erreur activation son :", erreur);
            mettreAJourStatutAlarme('bloque');
        }
    }
    

    // Jouer une sonnerie pendant 5 secondes
    function jouerSonnerie() {

    if (!audioContext || audioContext.state !== 'running')
        return false;

    const debut = audioContext.currentTime;

    // 20 bips sur 10 secondes
    for (let i = 0; i < 20; i++) {

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
	
	oscillator.type = 'triangle';
	oscillator.frequency.value = 660;
        //oscillator.type = 'square';

        // Alternance de deux fréquences
        //oscillator.frequency.value =  i % 2 === 0 ? 500 : 700;

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        const t = debut + i * 0.5;

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
        gain.gain.setValueAtTime(0.15, t + 0.35);
        gain.gain.linearRampToValueAtTime(0, t + 0.4);

        oscillator.start(t);
        oscillator.stop(t + 0.42);
    }

    return true;
	}

    // Vérifier les rendez-vous toutes les 15 secondes
    function verifierAlarmes() {

        if (!Array.isArray(events))
            return;

        const maintenant = Date.now();

        // 60, 51 et 42 minutes avant le rendez-vous
        //const delais = [60, 51, 42];
        const delais = [3,2,1];

        for (const evenement of events) {

            if (!evenement.startMs)
                continue;

            for (let i = 0; i < delais.length; i++) {

                const heureAlarme =
                    evenement.startMs - delais[i] * 60000;

                const identifiant =
                    (evenement.id || evenement.title) +
                    '_' + evenement.startMs +
                    '_' + i;

                if (alarmesDeclenchees.has(identifiant))
                    continue;

                // Fenêtre de déclenchement de 60 secondes
                if (
                    maintenant >= heureAlarme &&
                    maintenant < heureAlarme + 60000
                ) {

                    if (jouerSonnerie()) {

                        alarmesDeclenchees.add(identifiant);

                        localStorage.setItem(
                            CLE_ALARMES,
                            JSON.stringify(
                                [...alarmesDeclenchees]
                            )
                        );

                        console.log(
                            "Alarme seb : " + evenement.title
                        );
                    }
                }
            }
        }
    }

    // Vérification périodique
    setInterval(verifierAlarmes, 15000);
    document.getElementById('btnActiverSon')
        .addEventListener('click', activerSon);
    function mettreAJourStatutAlarme(etat) {
        const element = document.getElementById('statutAlarme');

        if (!element) return;

        element.className = 'statut-alarme';

        switch (etat) {

            case 'active':
                element.classList.add('active');
                element.textContent = '🟢 Alarmes activées';
                break;

            case 'bloque':
                element.classList.add('bloque');
                element.textContent = '🟠 Son bloqué';
                break;

            default:
                element.classList.add('desactive');
                element.textContent = '🔴 Alarmes désactivées';
        }
    }
    setInterval(function () {
        if (audioContext && audioContext.state === 'running') {
            mettreAJourStatutAlarme('active');
        }
        else {
            mettreAJourStatutAlarme('desactive');
        }

    }, 5000);
    mettreAJourStatutAlarme('desactive');
})();