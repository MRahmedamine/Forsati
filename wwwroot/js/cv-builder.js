/* ==========================================================================
   FORSATI — Créateur de CV
   Tout reste dans le navigateur : l'état est enregistré dans localStorage,
   l'aperçu est un rendu HTML de la feuille A4, le PDF vient de l'impression.
   Dans le projet ASP.NET Core MVC, l'enregistrement du CV dans le profil
   candidat se branchera sur la méthode save() (POST du JSON de l'état).
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'forsati.cv.v1';
  var PAGE_W = 794, PAGE_H = 1123, PAD = 53;
  var LEVELS = ['Langue maternelle', 'Courant', 'Professionnel', 'Intermédiaire', 'Notions'];
  var DASH = ' – ';

  /* ---------- Outils ---------- */
  function uid() { return 'i' + Math.random().toString(36).slice(2, 8); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lines(t) {
    return String(t || '').split(/\r?\n/).map(function (l) { return l.replace(/^\s*[-•·*]\s*/, '').trim(); }).filter(Boolean);
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v || ''); }
  function digits(v) { return String(v || '').replace(/\D/g, ''); }

  /* ---------- Données ---------- */
  function newExp() { return { id: uid(), role: '', company: '', city: '', start: '', end: '', current: false, desc: '' }; }
  function newEdu() { return { id: uid(), degree: '', school: '', city: '', start: '', end: '' }; }
  function newLang() { return { id: uid(), name: '', level: 'Courant' }; }

  function blank() {
    return {
      tpl: 'classique', accent: '#2c3dcb', photo: '',
      basics: { name: '', title: '', email: '', phone: '', city: '', link: '' },
      summary: '', exp: [newExp()], edu: [newEdu()], skills: [], langs: [newLang()]
    };
  }

  function sample() {
    return {
      tpl: 'classique', accent: '#2c3dcb', photo: '',
      basics: { name: 'Salma Benkirane', title: 'Développeuse full stack', email: 'salma.benkirane@exemple.ma', phone: '06 12 34 56 78', city: 'Rabat, Maroc', link: 'linkedin.com/in/salma-benkirane' },
      summary: 'Développeuse full stack avec 4 ans d’expérience en ASP.NET Core et React. J’ai conçu des plateformes de gestion utilisées par plus de 3 000 personnes et réduit de 35 % le temps de traitement des demandes côté back-office. Je cherche un poste où le produit et la technique avancent ensemble.',
      exp: [
        { id: uid(), role: 'Développeuse full stack', company: 'Atlas Digital', city: 'Rabat', start: '03/2023', end: '', current: true,
          desc: 'Développement d’une plateforme de suivi des candidatures (ASP.NET Core, SQL Server, React) utilisée par 3 200 candidats\nMise en place de tests automatisés : 70 % de couverture sur les modules critiques\nRefonte du back-office : 35 % de temps de traitement en moins' },
        { id: uid(), role: 'Développeuse web junior', company: 'Zellij Studio', city: 'Casablanca', start: '09/2021', end: '02/2023', current: false,
          desc: 'Intégration de 12 sites vitrines responsive pour des PME marocaines\nOptimisation des performances : score Lighthouse passé de 54 à 92' }
      ],
      edu: [{ id: uid(), degree: 'Licence professionnelle en développement informatique', school: 'Faculté des sciences, Université Mohammed V', city: 'Rabat', start: '2018', end: '2021' }],
      skills: ['ASP.NET Core', 'C#', 'SQL Server', 'React', 'API REST'],
      langs: [{ id: uid(), name: 'Arabe', level: 'Langue maternelle' }, { id: uid(), name: 'Français', level: 'Courant' }, { id: uid(), name: 'Anglais', level: 'Professionnel' }]
    };
  }

  function normalize(raw) {
    var b = blank();
    if (!raw || typeof raw !== 'object') return b;
    var s = {};
    s.tpl = ['classique', 'elegant', 'moderne'].indexOf(raw.tpl) > -1 ? raw.tpl : b.tpl;
    s.accent = /^#[0-9a-f]{6}$/i.test(raw.accent || '') ? raw.accent : b.accent;
    s.photo = typeof raw.photo === 'string' && raw.photo.indexOf('data:image/') === 0 ? raw.photo : '';
    s.basics = Object.assign({}, b.basics, raw.basics || {});
    s.summary = String(raw.summary || '');
    function list(a, mk) { return Array.isArray(a) ? a.map(function (x) { return Object.assign(mk(), x, { id: (x && x.id) || uid() }); }) : []; }
    s.exp = list(raw.exp, newExp); s.edu = list(raw.edu, newEdu); s.langs = list(raw.langs, newLang);
    s.skills = Array.isArray(raw.skills) ? raw.skills.map(String).filter(Boolean) : [];
    return s;
  }

  /* ---------- Score de lisibilité (11 points de contrôle, total 100) ---------- */
  function computeScore(s, pages) {
    var b = s.basics, checks = [];
    function add(id, label, pts, max, tip) { checks.push({ id: id, label: label, pts: pts, max: max, tip: tip, status: pts >= max ? 'ok' : (pts > 0 ? 'part' : 'no') }); }

    add('ident', 'Nom et intitulé de poste', (b.name.trim() ? 5 : 0) + (b.title.trim() ? 5 : 0), 10,
      'Indiquez votre nom et un intitulé clair, par exemple « Comptable confirmée ».');
    add('contact', 'E-mail et téléphone', (validEmail(b.email.trim()) ? 5 : 0) + (digits(b.phone).length >= 9 ? 5 : 0), 10,
      'Renseignez un e-mail valide et un numéro de téléphone complet.');
    add('city', 'Ville', b.city.trim() ? 5 : 0, 5, 'Indiquez votre ville : les recruteurs filtrent souvent par lieu.');

    var sl = s.summary.trim().length;
    add('summary', 'Résumé du profil', sl >= 120 && sl <= 700 ? 10 : (sl >= 40 ? 5 : 0), 10,
      sl > 700 ? 'Raccourcissez le résumé : 2 à 4 phrases suffisent.' : 'Rédigez 2 à 4 phrases (au moins 120 caractères) sur votre expérience et votre objectif.');

    var full = s.exp.filter(function (e) { return e.role.trim() && e.company.trim() && e.start.trim(); });
    var anyRole = s.exp.some(function (e) { return e.role.trim(); });
    add('exp', 'Expérience complète', full.length ? 15 : (anyRole ? 7 : 0), 15,
      'Ajoutez au moins un poste avec l’entreprise et la date de début.');

    var withLines = full.filter(function (e) { return lines(e.desc).length >= 2; });
    add('bullets', 'Missions détaillées', !full.length ? 0 : (withLines.length === full.length ? 10 : (withLines.length ? 5 : 0)), 10,
      'Décrivez chaque poste en 2 à 4 missions, une par ligne.');

    var hasNum = s.exp.some(function (e) { return /\d/.test(e.desc); });
    add('numbers', 'Résultats chiffrés', hasNum ? 10 : 0, 10,
      'Ajoutez au moins un chiffre (volume, durée, pourcentage) pour rendre un résultat concret.');

    var eduFull = s.edu.some(function (e) { return e.degree.trim() && e.school.trim(); });
    var eduAny = s.edu.some(function (e) { return e.degree.trim() || e.school.trim(); });
    add('edu', 'Formation', eduFull ? 10 : (eduAny ? 5 : 0), 10, 'Ajoutez votre diplôme le plus récent avec l’établissement.');

    var n = s.skills.length;
    add('skills', 'Compétences', n >= 6 ? 10 : (n >= 3 ? 5 : 0), 10,
      'Listez au moins 6 compétences, avec les mots que l’on retrouve dans les offres visées.');

    add('langs', 'Langues', s.langs.some(function (l) { return l.name.trim(); }) ? 5 : 0, 5, 'Ajoutez au moins une langue et votre niveau.');
    add('length', 'Longueur', pages <= 2 && (full.length || sl > 0 || n > 0) ? 5 : 0, 5, 'Le CV dépasse 2 pages : gardez les expériences les plus récentes et les plus utiles.');

    var total = checks.reduce(function (a, c) { return a + c.pts; }, 0);
    var level = total >= 85 ? 'ok' : (total >= 60 ? 'mid' : 'low');
    var label = total >= 85 ? 'Prêt à envoyer' : (total >= 60 ? 'Presque prêt' : 'À compléter');
    return { score: total, level: level, label: label, checks: checks };
  }

  /* ---------- Rendu de la feuille ---------- */
  function ph(v, fallback) { return v ? esc(v) : '<span class="ph">' + esc(fallback) + '</span>'; }

  function cvHTML(s) {
    var b = s.basics, h = '';
    var contact = [b.email, b.phone, b.city, b.link].filter(function (x) { return x && x.trim(); });

    h += '<header class="cv-head"><div class="cv-id"><h1 class="cv-name">' + ph(b.name.trim(), 'Votre nom') + '</h1>';
    h += '<p class="cv-role">' + ph(b.title.trim(), 'Intitulé du poste visé') + '</p>';
    if (contact.length) h += '<p class="cv-contact">' + contact.map(function (c) { return '<span>' + esc(c.trim()) + '</span>'; }).join(' ') + '</p>';
    h += '</div>';
    if (s.photo) h += '<img class="cv-photo" src="' + esc(s.photo) + '" alt="Photo de ' + esc(b.name.trim() || 'la personne') + '">';
    h += '</header>';

    if (s.summary.trim()) h += '<section class="cv-sec"><h2>Profil</h2><p>' + esc(s.summary.trim()) + '</p></section>';

    var exp = s.exp.filter(function (e) { return e.role.trim() || e.company.trim(); });
    if (exp.length) {
      h += '<section class="cv-sec"><h2>Expérience professionnelle</h2>';
      exp.forEach(function (e) {
        var dates = [e.start.trim(), e.current ? 'Aujourd’hui' : e.end.trim()].filter(Boolean).join(DASH);
        var sub = [e.company.trim(), e.city.trim()].filter(Boolean).join(', ');
        var ls = lines(e.desc);
        h += '<div class="cv-entry"><div class="cv-row"><b>' + esc(e.role.trim() || 'Poste') + '</b>' + (dates ? '<span class="cv-dates">' + esc(dates) + '</span>' : '') + '</div>';
        if (sub) h += '<div class="cv-sub">' + esc(sub) + '</div>';
        if (ls.length) h += '<ul>' + ls.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
        h += '</div>';
      });
      h += '</section>';
    }

    var edu = s.edu.filter(function (e) { return e.degree.trim() || e.school.trim(); });
    if (edu.length) {
      h += '<section class="cv-sec"><h2>Formation</h2>';
      edu.forEach(function (e) {
        var dates = [e.start.trim(), e.end.trim()].filter(Boolean).join(DASH);
        var sub = [e.school.trim(), e.city.trim()].filter(Boolean).join(', ');
        h += '<div class="cv-entry"><div class="cv-row"><b>' + esc(e.degree.trim() || 'Diplôme') + '</b>' + (dates ? '<span class="cv-dates">' + esc(dates) + '</span>' : '') + '</div>';
        if (sub) h += '<div class="cv-sub">' + esc(sub) + '</div>';
        h += '</div>';
      });
      h += '</section>';
    }

    if (s.skills.length) h += '<section class="cv-sec"><h2>Compétences</h2><p>' + esc(s.skills.join(', ')) + '</p></section>';

    var langs = s.langs.filter(function (l) { return l.name.trim(); });
    if (langs.length) h += '<section class="cv-sec"><h2>Langues</h2><p>' + langs.map(function (l) { return esc(l.name.trim()) + ' (' + esc(l.level.toLowerCase()) + ')'; }).join(', ') + '</p></section>';

    return h;
  }

  /* Export pour les tests Node */
  if (typeof document === 'undefined') {
    module.exports = { computeScore: computeScore, cvHTML: cvHTML, sample: sample, blank: blank, normalize: normalize, lines: lines };
    return;
  }

  /* ======================================================================
     Interface
     ====================================================================== */
  var $ = function (q, r) { return (r || document).querySelector(q); };
  var $$ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); };

  var state;
  try { var saved = localStorage.getItem(KEY); state = saved ? normalize(JSON.parse(saved)) : sample(); } catch (e) { state = sample(); }

  var paper = $('#paper'), frame = $('#paperFrame');
  var lastPages = 1, saveTimer = null;

  /* --- Ajustement de la feuille à la largeur disponible --- */
  function fit() {
    var w = frame.clientWidth;
    if (!w) return;
    var sc = w / PAGE_W;
    paper.style.setProperty('--s', sc);
    frame.style.height = Math.ceil(paper.offsetHeight * sc) + 'px';
  }
  function measureBars() {
    var nav = $('.site-nav'), bar = $('.cvb-bar');
    if (nav) document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px');
    if (bar) document.documentElement.style.setProperty('--bar-h', bar.offsetHeight + 'px');
  }

  /* --- Aperçu --- */
  function renderPreview() {
    paper.className = 'paper t-' + state.tpl;
    paper.style.setProperty('--accent', state.accent);
    paper.innerHTML = cvHTML(state);
    if (frame.clientWidth) {
      var content = paper.offsetHeight - PAD * 2;
      lastPages = Math.max(1, Math.ceil(content / (PAGE_H - PAD * 2)));
    }
    $('#pageCount').textContent = lastPages + (lastPages > 1 ? ' pages' : ' page');
    fit();
  }

  /* --- Score --- */
  var C = 2 * Math.PI * 17;
  function renderScore() {
    var r = computeScore(state, lastPages);
    var wrap = $('.score-wrap');
    wrap.classList.remove('is-ok', 'is-mid', 'is-low');
    wrap.classList.add('is-' + r.level);
    $('#ringVal').style.strokeDashoffset = C * (1 - r.score / 100);
    $('#ringNum').textContent = r.score;
    $('#scoreLabel').textContent = r.label;
    var todo = r.checks.filter(function (c) { return c.status !== 'ok'; });
    var done = r.checks.filter(function (c) { return c.status === 'ok'; });
    $('#scoreSub').textContent = todo.length ? todo.length + (todo.length > 1 ? ' points à corriger' : ' point à corriger') : 'Rien à corriger';
    $('#scoreTitle').textContent = 'Score de lisibilité : ' + r.score + ' sur 100';

    var h = '';
    if (!todo.length) h += '<p class="all-good">Les 11 points de contrôle sont validés.</p>';
    else h += '<ul class="fixes">' + todo.map(function (c) {
      return '<li><span class="mk ' + c.status + '" aria-hidden="true"></span><div><b>' + esc(c.label) + '</b><span class="tip">' + esc(c.tip) + '</span></div><span class="gain">+' + (c.max - c.pts) + ' pts</span></li>';
    }).join('') + '</ul>';
    if (done.length && todo.length) h += '<details class="done-list"><summary>' + done.length + ' points validés</summary><ul class="fixes">' + done.map(function (c) {
      return '<li><span class="mk ok" aria-hidden="true"></span><div><b>' + esc(c.label) + '</b></div><span class="gain"></span></li>';
    }).join('') + '</ul></details>';
    $('#scoreList').innerHTML = h;
  }

  /* --- Résumés des blocs --- */
  function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }
  function renderSummaries() {
    function set(id, has, text) {
      var d = $('#blk-' + id); if (!d) return;
      d.classList.toggle('has', !!has);
      $('.sum', d).textContent = text;
    }
    var b = state.basics;
    set('ident', b.name.trim() && b.title.trim(), b.name.trim() || 'À compléter');
    var sl = state.summary.trim().length;
    set('summary', sl > 0, sl ? sl + ' caractères' : 'À compléter');
    var ne = state.exp.filter(function (e) { return e.role.trim() || e.company.trim(); }).length;
    set('exp', ne, ne ? plural(ne, 'poste', 'postes') : 'À compléter');
    var nf = state.edu.filter(function (e) { return e.degree.trim() || e.school.trim(); }).length;
    set('edu', nf, nf ? plural(nf, 'formation', 'formations') : 'À compléter');
    set('skills', state.skills.length, state.skills.length ? plural(state.skills.length, 'compétence', 'compétences') : 'À compléter');
    var nl = state.langs.filter(function (l) { return l.name.trim(); }).length;
    set('langs', nl, nl ? plural(nl, 'langue', 'langues') : 'À compléter');
    $('#sumCount').textContent = sl;
  }

  function touch() {
    renderPreview();
    renderScore();
    renderSummaries();
    clearTimeout(saveTimer);
    $('#saveState').textContent = 'Enregistrement…';
    saveTimer = setTimeout(save, 350);
  }

  function save() {
    var t = new Date(), hh = ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2);
    try { localStorage.setItem(KEY, JSON.stringify(state)); $('#saveState').textContent = 'Enregistré sur cet appareil à ' + hh; }
    catch (e) { $('#saveState').textContent = 'Enregistrement impossible : le stockage du navigateur est plein ou bloqué.'; }
  }

  /* --- Listes dynamiques --- */
  function fld(listId, id, k, label, val, extra) {
    var fid = listId + '-' + id + '-' + k;
    return '<div' + (extra && extra.cls ? ' class="' + extra.cls + '"' : '') + '><label class="form-label" for="' + fid + '">' + label + '</label><input class="form-control" id="' + fid + '" data-k="' + k + '" value="' + esc(val) + '"' + (extra && extra.ph ? ' placeholder="' + esc(extra.ph) + '"' : '') + (extra && extra.dis ? ' disabled' : '') + (extra && extra.auto ? ' autocomplete="' + extra.auto + '"' : '') + '></div>';
  }
  function head(kind, noun, i, n) {
    return '<div class="item-head"><strong>' + noun + ' ' + (i + 1) + '</strong>' +
      '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-act="up" aria-label="Monter ' + noun.toLowerCase() + ' ' + (i + 1) + '"' + (i === 0 ? ' disabled' : '') + '><svg class="ic ic-s" aria-hidden="true"><use href="#cv-up"/></svg></button>' +
      '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-act="down" aria-label="Descendre ' + noun.toLowerCase() + ' ' + (i + 1) + '"' + (i === n - 1 ? ' disabled' : '') + '><svg class="ic ic-s" aria-hidden="true"><use href="#cv-down"/></svg></button>' +
      '<button type="button" class="btn btn-ghost danger btn-icon btn-sm" data-act="del" aria-label="Supprimer ' + noun.toLowerCase() + ' ' + (i + 1) + '"><svg class="ic" aria-hidden="true"><use href="#bi-trash"/></svg></button></div>';
  }

  function renderExp() {
    $('#expList').innerHTML = state.exp.map(function (e, i) {
      return '<div class="item" data-list="exp" data-id="' + e.id + '">' + head('exp', 'Expérience', i, state.exp.length) +
        '<div class="fg">' +
        fld('exp', e.id, 'role', 'Poste', e.role, { ph: 'Développeuse full stack' }) +
        fld('exp', e.id, 'company', 'Entreprise', e.company, { ph: 'Atlas Digital' }) +
        fld('exp', e.id, 'city', 'Ville', e.city, { ph: 'Rabat' }) +
        '<div class="two">' + fld('exp', e.id, 'start', 'Début', e.start, { ph: '03/2023' }) + fld('exp', e.id, 'end', 'Fin', e.end, { ph: '02/2025', dis: e.current }) + '</div>' +
        '<div class="full"><label class="d-flex align-items-center gap-2 fw-semibold" for="exp-' + e.id + '-current"><input class="form-check-input mt-0" type="checkbox" id="exp-' + e.id + '-current" data-k="current"' + (e.current ? ' checked' : '') + '> Poste actuel</label></div>' +
        '<div class="full"><label class="form-label" for="exp-' + e.id + '-desc">Missions et résultats</label><textarea class="form-control" rows="4" id="exp-' + e.id + '-desc" data-k="desc" placeholder="Une mission par ligne">' + esc(e.desc) + '</textarea><div class="hint">Une mission par ligne. Ajoutez des chiffres quand vous le pouvez.</div></div>' +
        '</div></div>';
    }).join('');
  }
  function renderEdu() {
    $('#eduList').innerHTML = state.edu.map(function (e, i) {
      return '<div class="item" data-list="edu" data-id="' + e.id + '">' + head('edu', 'Formation', i, state.edu.length) +
        '<div class="fg">' +
        fld('edu', e.id, 'degree', 'Diplôme', e.degree, { cls: 'full', ph: 'Licence professionnelle en développement informatique' }) +
        fld('edu', e.id, 'school', 'Établissement', e.school, { ph: 'Faculté des sciences' }) +
        fld('edu', e.id, 'city', 'Ville', e.city, { ph: 'Rabat' }) +
        fld('edu', e.id, 'start', 'Début', e.start, { ph: '2018' }) +
        fld('edu', e.id, 'end', 'Fin', e.end, { ph: '2021' }) +
        '</div></div>';
    }).join('');
  }
  function renderLangs() {
    $('#langList').innerHTML = state.langs.map(function (l, i) {
      var opts = LEVELS.map(function (v) { return '<option' + (v === l.level ? ' selected' : '') + '>' + v + '</option>'; }).join('');
      return '<div class="item" data-list="langs" data-id="' + l.id + '">' + head('langs', 'Langue', i, state.langs.length) +
        '<div class="fg">' + fld('langs', l.id, 'name', 'Langue', l.name, { ph: 'Français' }) +
        '<div><label class="form-label" for="langs-' + l.id + '-level">Niveau</label><select class="form-select" id="langs-' + l.id + '-level" data-k="level">' + opts + '</select></div></div></div>';
    }).join('');
  }
  function renderChips() {
    $('#skillChips').innerHTML = state.skills.map(function (k, i) {
      return '<span class="chip">' + esc(k) + '<button type="button" data-skill-del="' + i + '" aria-label="Retirer ' + esc(k) + '"><svg class="ic" aria-hidden="true"><use href="#bi-x-lg"/></svg></button></span>';
    }).join('');
  }
  function renderPhoto() {
    var ph = $('#photoPh');
    ph.classList.toggle('has', !!state.photo);
    ph.innerHTML = state.photo ? '<img src="' + esc(state.photo) + '" alt="Votre photo">' : '<svg class="ic ic-s" aria-hidden="true"><use href="#cv-image"/></svg>';
    $('#photoRemove').hidden = !state.photo;
    $('#photoPick').textContent = state.photo ? 'Changer la photo' : 'Ajouter une photo';
  }

  function listOf(name) { return state[name]; }
  var MAKE = { exp: newExp, edu: newEdu, langs: newLang };
  var REDRAW = { exp: renderExp, edu: renderEdu, langs: renderLangs };

  /* --- Événements du formulaire --- */
  var form = $('#cvForm');

  form.addEventListener('input', function (e) {
    var t = e.target;
    var item = t.closest('.item[data-list]');
    if (item && t.dataset.k) {
      var rec = listOf(item.dataset.list).filter(function (x) { return x.id === item.dataset.id; })[0];
      if (!rec) return;
      rec[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value;
      if (t.dataset.k === 'current') { var end = $('[data-k="end"]', item); if (end) end.disabled = t.checked; }
    } else if (t.dataset.b) {
      state.basics[t.dataset.b] = t.value;
      if (t.dataset.b === 'email') {
        var bad = t.value.trim() && !validEmail(t.value.trim());
        t.classList.toggle('is-invalid', !!bad);
        t.setAttribute('aria-invalid', bad ? 'true' : 'false');
      }
    } else if (t.id === 'summary') {
      state.summary = t.value;
    } else return;
    touch();
  });

  form.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (btn) {
      var item = btn.closest('.item[data-list]'), name = item.dataset.list, arr = listOf(name);
      var idx = arr.findIndex(function (x) { return x.id === item.dataset.id; });
      if (btn.dataset.act === 'del') {
        arr.splice(idx, 1);
        if (!arr.length && name !== 'langs') arr.push(MAKE[name]());
      } else {
        var to = btn.dataset.act === 'up' ? idx - 1 : idx + 1;
        if (to < 0 || to >= arr.length) return;
        var tmp = arr[idx]; arr[idx] = arr[to]; arr[to] = tmp;
      }
      var movedId = item.dataset.id, act = btn.dataset.act;
      REDRAW[name]();
      var again = act === 'del' ? $('[data-add="' + name + '"]')
        : ($('[data-id="' + movedId + '"] [data-act="' + act + '"]:not(:disabled)') || $('[data-id="' + movedId + '"] [data-act]:not(:disabled)'));
      if (again) again.focus();
      touch();
      return;
    }
    var add = e.target.closest('[data-add]');
    if (add) {
      var n = add.dataset.add;
      listOf(n).push(MAKE[n]());
      REDRAW[n]();
      var last = $$('[data-list="' + n + '"]').pop();
      var first = last && $('input', last);
      if (first) first.focus();
      touch();
      return;
    }
    var sd = e.target.closest('[data-skill-del]');
    if (sd) {
      state.skills.splice(+sd.dataset.skillDel, 1);
      renderChips(); touch();
      $('#skillIn').focus();
    }
  });

  /* Compétences : Entrée, virgule ou bouton */
  function addSkills() {
    var inp = $('#skillIn');
    var parts = inp.value.split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!parts.length) return;
    parts.forEach(function (p) {
      var dup = state.skills.some(function (k) { return k.toLowerCase() === p.toLowerCase(); });
      if (!dup && state.skills.length < 30) state.skills.push(p);
    });
    inp.value = '';
    renderChips(); touch();
  }
  $('#skillIn').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkills(); }
  });
  $('#skillAdd').addEventListener('click', function () { addSkills(); $('#skillIn').focus(); });

  /* Photo : recadrée en carré et réduite avant stockage */
  $('#photoPick').addEventListener('click', function () { $('#photoFile').click(); });
  $('#photoRemove').addEventListener('click', function () { state.photo = ''; $('#photoErr').textContent = ''; renderPhoto(); touch(); });
  $('#photoFile').addEventListener('change', function (e) {
    var f = e.target.files[0], err = $('#photoErr');
    err.textContent = '';
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { err.textContent = 'Format non pris en charge. Utilisez une image JPG, PNG ou WebP.'; e.target.value = ''; return; }
    if (f.size > 6 * 1024 * 1024) { err.textContent = 'Image trop lourde (6 Mo maximum).'; e.target.value = ''; return; }
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var side = Math.min(img.width, img.height), out = 360;
        var cv = document.createElement('canvas'); cv.width = cv.height = out;
        cv.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out);
        state.photo = cv.toDataURL('image/jpeg', 0.86);
        renderPhoto(); touch();
      };
      img.onerror = function () { err.textContent = 'Cette image ne peut pas être lue. Essayez-en une autre.'; };
      img.src = rd.result;
    };
    rd.readAsDataURL(f);
    e.target.value = '';
  });

  /* Modèle, couleur, vue mobile */
  $$('input[name="tpl"]').forEach(function (r) { r.addEventListener('change', function () { state.tpl = r.value; touch(); }); });
  $$('input[name="accent"]').forEach(function (r) { r.addEventListener('change', function () { state.accent = r.value; touch(); }); });
  $$('input[name="view"]').forEach(function (r) {
    r.addEventListener('change', function () {
      $('.cvb-grid').dataset.pane = r.value;
      requestAnimationFrame(function () { renderPreview(); renderScore(); window.scrollTo({ top: $('#editeur').offsetTop - 8 }); });
    });
  });

  /* Panneau du score */
  var sBtn = $('#scoreBtn'), sPanel = $('#scorePanel');
  function toggleScore(open) {
    sPanel.hidden = !open; sBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  sBtn.addEventListener('click', function () { toggleScore(sPanel.hidden); });
  document.addEventListener('click', function (e) { if (!sPanel.hidden && !e.target.closest('.score-wrap')) toggleScore(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sPanel.hidden) { toggleScore(false); sBtn.focus(); } });

  /* PDF : l'impression du navigateur, texte sélectionnable */
  var oldTitle = document.title;
  $('#dlBtn').addEventListener('click', function () {
    toggleScore(false);
    var n = state.basics.name.trim();
    oldTitle = document.title;
    document.title = 'CV' + (n ? ' ' + n : '');
    window.print();
  });
  window.addEventListener('afterprint', function () { document.title = oldTitle; });

  /* Repartir de zéro : confirmation en deux temps, sans boîte de dialogue */
  var reset = $('#resetBtn'), resetT;
  reset.addEventListener('click', function () {
    if (!reset.classList.contains('armed')) {
      reset.classList.add('armed'); reset.textContent = 'Confirmer l’effacement';
      resetT = setTimeout(disarm, 4500); return;
    }
    clearTimeout(resetT); disarm();
    state = blank(); hydrate(); touch();
    $('#blk-ident').open = true;
    $('#cvName').focus();
  });
  function disarm() { reset.classList.remove('armed'); reset.textContent = 'Repartir d’un CV vide'; }

  /* --- Hydratation --- */
  function hydrate() {
    var b = state.basics;
    $$('[data-b]').forEach(function (i) { i.value = b[i.dataset.b] || ''; i.classList.remove('is-invalid'); });
    $('#summary').value = state.summary;
    renderExp(); renderEdu(); renderLangs(); renderChips(); renderPhoto();
    $$('input[name="tpl"]').forEach(function (r) { r.checked = r.value === state.tpl; });
    $$('input[name="accent"]').forEach(function (r) { r.checked = r.value.toLowerCase() === state.accent.toLowerCase(); });
  }

  /* --- Démarrage --- */
  hydrate();
  $('#blk-ident').open = true;
  renderPreview(); renderScore(); renderSummaries(); measureBars();
  renderPreview();
  var wasSaved = false; try { wasSaved = !!localStorage.getItem(KEY); } catch (e) {}
  $('#saveState').textContent = wasSaved ? 'CV retrouvé sur cet appareil' : 'Exemple chargé : remplacez-le par vos informations';

  if (window.ResizeObserver) {
    new ResizeObserver(function () { fit(); }).observe(frame);
    new ResizeObserver(function () { measureBars(); }).observe($('.cvb-bar'));
  }
  window.addEventListener('resize', function () { measureBars(); fit(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { renderPreview(); renderScore(); });
})();
