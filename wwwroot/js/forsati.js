/* ==========================================================================
   FORSATI — Comportements de la template (données d'exemple, sans serveur)
   Dans le projet ASP.NET Core MVC, ces comportements sont remplacés par les
   Controllers ; la validation côté serveur reste obligatoire.
   ========================================================================== */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Toast ---------- */
  function toast(msg) {
    var zone = $('.toast-zone');
    if (!zone) { zone = document.createElement('div'); zone.className = 'toast-zone'; zone.setAttribute('role', 'status'); zone.setAttribute('aria-live', 'polite'); document.body.appendChild(zone); }
    var t = document.createElement('div');
    t.className = 'f-toast';
    t.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#bi-check-circle-fill"/></svg><span></span>';
    t.lastChild.textContent = msg;
    zone.appendChild(t);
    setTimeout(function () { t.remove(); }, 3600);
  }
  window.forsatiToast = toast;

  /* ---------- Validation des formulaires (messages explicites) ---------- */
  $$('form.needs-validation').forEach(function (form) {
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var pw = $('[data-match]', form);
      if (pw) {
        var ref = $(pw.getAttribute('data-match'), form);
        pw.setCustomValidity(ref && pw.value !== ref.value ? 'Les mots de passe ne correspondent pas.' : '');
      }
      form.classList.add('was-validated');
      if (!form.checkValidity()) {
        var bad = $(':invalid', form); if (bad) bad.focus();
        return;
      }
      var next = form.getAttribute('data-next');
      if (form.id === 'loginForm') {
        var mail = ($('#email', form).value || '').toLowerCase();
        var al = $('#loginAlert'); if (al) al.hidden = mail.indexOf('desactive') !== 0;
        if (mail.indexOf('desactive') === 0) { return; }
        next = mail.indexOf('admin') === 0 ? '/Admin/Dashboard' : (mail.indexOf('entreprise') === 0 || mail.indexOf('rh') === 0) ? '/Entreprise/Dashboard' : '/Candidat/Dashboard';
      }
      if (form.id === 'registerForm') {
        var role = ($('input[name=role]:checked', form) || {}).value;
        next = role === 'entreprise' ? '/Entreprise/Dashboard#profil' : '/Candidat/Dashboard#profil';
      }
      if (next) { window.location.href = next; return; }
      var msg = form.getAttribute('data-toast');
      if (msg) toast(msg);
      form.classList.remove('was-validated');
      var back = form.getAttribute('data-back-view');
      if (back) showView(back);
    });
  });

  /* ---------- Afficher / masquer le mot de passe ---------- */
  $$('[data-toggle-pass]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = $(btn.getAttribute('data-toggle-pass'));
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
      btn.querySelector('use').setAttribute('href', show ? '#bi-eye-slash' : '#bi-eye');
    });
  });

  /* ---------- Inscription : champs selon le rôle ---------- */
  var roleRadios = $$('input[name=role]');
  function applyRole() {
    var r = ($('input[name=role]:checked') || {}).value;
    $$('[data-role-fields]').forEach(function (g) {
      var on = g.getAttribute('data-role-fields') === r;
      g.hidden = !on;
      $$('input,select', g).forEach(function (i) { i.disabled = !on; });
    });
    var h = $('#roleTitle'); if (h) h.textContent = r === 'entreprise' ? 'Créez l’espace de votre entreprise' : 'Créez votre profil candidat';
  }
  if (roleRadios.length) {
    roleRadios.forEach(function (r) { r.addEventListener('change', applyRole); });
    var q = new URLSearchParams(location.search).get('role');
    if (q) { var t = $('input[name=role][value=' + q + ']'); if (t) t.checked = true; }
    applyRole();
  }

  /* ---------- Dépôt de fichier (type et taille limités) ---------- */
  $$('.dropzone').forEach(function (dz) {
    var input = $('input[type=file]', dz);
    if (!input) return;
    var name = $('[data-file-name]', dz);
    var allowed = (input.getAttribute('accept') || '').split(',').map(function (s) { return s.trim().toLowerCase(); });
    var max = parseFloat(input.getAttribute('data-max-mb') || '5') * 1024 * 1024;
    var err = dz.nextElementSibling && dz.nextElementSibling.classList.contains('dz-error') ? dz.nextElementSibling : null;
    input.addEventListener('change', function () {
      var f = input.files[0];
      dz.classList.remove('has-file', 'has-error');
      if (!f) return;
      var ext = '.' + f.name.split('.').pop().toLowerCase();
      if (allowed.length && allowed[0] && allowed.indexOf(ext) === -1) {
        dz.classList.add('has-error'); if (err) err.textContent = 'Format non accepté. Choisissez un fichier ' + allowed.join(', ').toUpperCase().replace(/\./g, '') + '.'; input.value = ''; return;
      }
      if (f.size > max) {
        dz.classList.add('has-error'); if (err) err.textContent = 'Fichier trop volumineux. La taille maximale est de ' + (max / 1048576) + ' Mo.'; input.value = ''; return;
      }
      dz.classList.add('has-file');
      if (name) name.textContent = f.name;
    });
  });

  /* ---------- Vues des tableaux de bord (hash) ---------- */
  var views = $$('.view');
  function showView(id) {
    if (!views.length) return;
    var found = views.some(function (v) { return v.id === id; });
    if (!found) id = views[0].id;
    views.forEach(function (v) { v.hidden = v.id !== id; });
    $$('[data-view]').forEach(function (l) {
      var on = l.getAttribute('data-view') === id;
      if (l.classList.contains('side-link')) l.classList.toggle('active', on);
      if (on) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current');
    });
    var tt = $('#topTitle'); var cur = $('#' + id);
    if (tt && cur) tt.textContent = cur.getAttribute('data-title') || '';
    var oc = document.getElementById('sideCanvas');
    if (oc && window.bootstrap) { var inst = bootstrap.Offcanvas.getInstance(oc); if (inst) inst.hide(); }
    window.scrollTo({ top: 0 });
  }
  window.showView = showView;
  if (views.length) {
    var go = function () { showView(location.hash.replace('#', '')); };
    window.addEventListener('hashchange', go); go();
    $$('[data-view]').forEach(function (l) {
      l.addEventListener('click', function (e) {
        var id = l.getAttribute('data-view');
        if (l.tagName === 'A' && l.getAttribute('href') && l.getAttribute('href').charAt(0) === '#') { return; }
        if (l.tagName === 'BUTTON') { e.preventDefault(); location.hash = id; }
      });
    });
  }

  /* ---------- Filtres par statut (tableaux et listes) ---------- */
  function recount(scope) {
    var items = $$('[data-status]', scope);
    $$('.seg button[data-filter]', scope).forEach(function (b) {
      var f = b.getAttribute('data-filter'); var n = $('.n', b);
      if (n) n.textContent = f === 'all' ? items.length : items.filter(function (i) { return i.getAttribute('data-status') === f || i.getAttribute('data-group') === f; }).length;
    });
  }
  $$('[data-filter-scope]').forEach(function (scope) {
    recount(scope);
    $$('.seg button[data-filter]', scope).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.seg button', scope).forEach(function (x) { x.classList.toggle('on', x === b); });
        scope.setAttribute('data-current', b.getAttribute('data-filter'));
        applyScope(scope);
      });
    });
    var sel = $('[data-offer-filter]', scope); if (sel) sel.addEventListener('change', function () { applyScope(scope); });
    var s = $('[data-user-search]', scope); if (s) s.addEventListener('input', function () { applyScope(scope); });
    applyScope(scope);
  });
  function applyScope(scope) {
    var f = scope.getAttribute('data-current') || 'all';
    var sel = $('[data-offer-filter]', scope); var o = sel ? sel.value : 'all';
    var s = $('[data-user-search]', scope); var q = s ? s.value.trim().toLowerCase() : '';
    var shown = 0;
    $$('[data-status]', scope).forEach(function (it) {
      var ok = (f === 'all' || it.getAttribute('data-status') === f || it.getAttribute('data-group') === f) &&
        (o === 'all' || it.getAttribute('data-offer') === o) &&
        (!q || it.textContent.toLowerCase().indexOf(q) !== -1);
      it.classList.toggle('is-hidden', !ok); if (ok) shown++;
    });
    var empty = $('[data-empty]', scope); if (empty) empty.hidden = shown !== 0;
  }

  /* ---------- Catalogue : recherche et filtres ---------- */
  var cat = $('#filters');
  if (cat) {
    var items = $$('.offer-item[data-title]');
    var qp = new URLSearchParams(location.search);
    ['q', 'ville', 'domaine'].forEach(function (k) { var el = $('[name=' + k + ']', cat); if (el && qp.get(k)) el.value = qp.get(k); });
    if (qp.get('contrat')) { var c = $('input[name=contrat][value="' + qp.get('contrat') + '"]', cat); if (c) c.checked = true; }
    var apply = function () {
      var q = ($('[name=q]', cat).value || '').trim().toLowerCase();
      var v = $('[name=ville]', cat).value, d = $('[name=domaine]', cat).value;
      var k = ($('input[name=contrat]:checked', cat) || {}).value || '';
      var n = 0;
      items.forEach(function (it) {
        var ok = (!q || (it.getAttribute('data-title') + ' ' + it.getAttribute('data-company')).toLowerCase().indexOf(q) !== -1) &&
          (!v || it.getAttribute('data-city') === v) && (!d || it.getAttribute('data-domain') === d) && (!k || it.getAttribute('data-contract') === k);
        it.hidden = !ok; if (ok) n++;
      });
      $('#resultCount').textContent = n;
      $('#resultLabel').textContent = n > 1 ? 'offres correspondent à votre recherche' : 'offre correspond à votre recherche';
      $('#noResult').hidden = n !== 0;
      var pg = $('#pager'); if (pg) pg.hidden = n === 0;
    };
    cat.addEventListener('submit', function (e) { e.preventDefault(); apply(); var b = $('#filtersBody'); if (b && window.bootstrap && b.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(b).hide(); });
    cat.addEventListener('input', function (e) { if (e.target.name === 'q') apply(); });
    cat.addEventListener('change', apply);
    $$('[data-reset]').forEach(function (b) { b.addEventListener('click', function () { cat.reset(); setTimeout(apply, 0); }); });
    apply();
  }

  /* ---------- Offre : états de candidature (RG05, RG06) ---------- */
  var applyBox = $('#applyBox');
  if (applyBox) {
    var setState = function (s) {
      $$('[data-state]', applyBox).forEach(function (el) { el.hidden = el.getAttribute('data-state') !== s; });
      $$('[data-set-state]').forEach(function (b) { b.classList.toggle('btn-primary', b.getAttribute('data-set-state') === s); b.classList.toggle('btn-outline-ink', b.getAttribute('data-set-state') !== s); });
    };
    $$('[data-set-state]').forEach(function (b) { b.addEventListener('click', function () { setState(b.getAttribute('data-set-state')); }); });
    var f = $('#applyForm');
    if (f) f.addEventListener('submit', function (e) {
      e.preventDefault();
      var file = $('input[type=file]', f);
      if (!file.files.length) { var dz = $('.dropzone', f); dz.classList.add('has-error'); $('.dz-error', f).textContent = 'Ajoutez votre CV pour envoyer votre candidature.'; return; }
      setState('sent'); toast('Candidature envoyée');
    });
    setState('candidat');
  }

  /* ---------- Modale de confirmation générique ---------- */
  var pending = null;
  var cm = document.getElementById('confirmModal');
  if (cm && window.bootstrap) {
    var modal = bootstrap.Modal.getOrCreateInstance(cm);
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-confirm]'); if (!t) return;
      e.preventDefault();
      var ico = $('.modal-ico', cm);
      ico.className = 'modal-ico ' + (t.getAttribute('data-tone') || 'danger');
      $('use', ico).setAttribute('href', '#bi-' + (t.getAttribute('data-icon') || 'trash'));
      $('.modal-title', cm).textContent = t.getAttribute('data-title');
      $('.modal-body', cm).textContent = t.getAttribute('data-text');
      var ok = $('#confirmOk', cm);
      ok.textContent = t.getAttribute('data-ok') || 'Confirmer';
      ok.className = 'btn ' + (t.getAttribute('data-btn') || 'btn-no');
      pending = t; modal.show();
    });
    $('#confirmOk', cm).addEventListener('click', function () {
      if (!pending) return;
      var t = pending; pending = null; modal.hide();
      var act = t.getAttribute('data-action');
      var row = t.closest('[data-row]');
      if (act === 'delete-row' && row) { var sc = row.closest('[data-filter-scope]'); row.remove(); if (sc) { recount(sc); applyScope(sc); } toast(t.getAttribute('data-done') || 'Supprimé'); }
      if (act === 'decide' && row) decide(row, t.getAttribute('data-decision'));
      if (act === 'toggle-user' && row) {
        var off = row.getAttribute('data-status') === 'actif';
        row.setAttribute('data-status', off ? 'desactive' : 'actif');
        var st = $('.js-state', row); st.className = 'status js-state ' + (off ? 'status-off' : 'status-ok'); st.textContent = off ? 'Désactivé' : 'Actif';
        var b = $('[data-action=toggle-user]', row);
        b.setAttribute('data-title', off ? 'Réactiver ce compte ?' : 'Désactiver ce compte ?');
        b.setAttribute('data-text', off ? 'L’utilisateur pourra à nouveau se connecter à Forsati.' : 'L’utilisateur ne pourra plus se connecter tant que le compte reste désactivé.');
        b.setAttribute('data-ok', off ? 'Réactiver' : 'Désactiver'); b.setAttribute('data-tone', off ? 'good' : 'warn'); b.setAttribute('data-btn', off ? 'btn-ok' : 'btn-primary');
        $('.lbl', b).textContent = off ? 'Réactiver' : 'Désactiver';
        $('use', b).setAttribute('href', off ? '#bi-person-check' : '#bi-person-slash');
        var sc2 = row.closest('[data-filter-scope]'); if (sc2) { recount(sc2); applyScope(sc2); }
        toast(off ? 'Compte désactivé' : 'Compte réactivé');
      }
      if (act === 'retire-offer' && row) {
        row.setAttribute('data-status', 'retiree');
        var s3 = $('.js-state', row); s3.className = 'status js-state status-no'; s3.textContent = 'Retirée';
        t.remove(); var sc3 = row.closest('[data-filter-scope]'); if (sc3) { recount(sc3); applyScope(sc3); } toast('Offre retirée de la plateforme');
      }
    });
  }

  /* ---------- Décision sur une candidature (RG08) ---------- */
  function decide(row, d) {
    var ok = d === 'accepte';
    row.setAttribute('data-status', ok ? 'accepte' : 'refuse');
    var st = $('.js-state', row); if (st) { st.className = 'status js-state ' + (ok ? 'status-ok' : 'status-no'); st.textContent = ok ? 'Acceptée' : 'Refusée'; }
    var acts = $('.acts', row);
    if (acts) { $$('[data-decision]', acts).forEach(function (b) { b.remove(); }); }
    $$('[data-decision-only]', row).forEach(function (b) { b.remove(); });
    var sc = row.closest('[data-filter-scope]'); if (sc) { recount(sc); applyScope(sc); }
    var cnt = $('#todoCount'); if (cnt) { var n = $$('[data-status=attente]').length; cnt.textContent = n; }
    toast(ok ? 'Candidature acceptée' : 'Candidature refusée');
    var oc = $('#candDetail'); if (oc && window.bootstrap) { var inst = bootstrap.Offcanvas.getInstance(oc); if (inst) inst.hide(); }
  }

  /* panneau de détail d'une candidature */
  $$('[data-open-detail]').forEach(function (b) {
    b.addEventListener('click', function () {
      var row = b.closest('[data-row]'); var oc = $('#candDetail'); if (!row || !oc) return;
      var d = JSON.parse(row.getAttribute('data-info'));
      $('#dName', oc).textContent = d.nom; $('#dAv', oc).textContent = d.ini; $('#dMail', oc).textContent = d.mail; $('#dTel', oc).textContent = d.tel;
      $('#dCity', oc).textContent = d.ville; $('#dOffer', oc).textContent = d.offre; $('#dDate', oc).textContent = d.date; $('#dCv', oc).textContent = d.cv;
      var s = row.getAttribute('data-status'); var st = $('#dState', oc);
      st.className = 'status ' + (s === 'accepte' ? 'status-ok' : s === 'refuse' ? 'status-no' : 'status-wait'); st.textContent = s === 'accepte' ? 'Acceptée' : s === 'refuse' ? 'Refusée' : 'En attente';
      var pend = s === 'attente';
      $$('[data-d-act]', oc).forEach(function (a) { a.hidden = !pend; a.setAttribute('data-name', d.nom); a._row = row; });
      oc._row = row;
      bootstrap.Offcanvas.getOrCreateInstance(oc).show();
    });
  });
  $$('[data-d-act]').forEach(function (a) {
    a.addEventListener('click', function () {
      var oc = $('#candDetail'); var row = oc._row; if (!row) return;
      var proxy = $('[data-decision="' + a.getAttribute('data-d-act') + '"]', row);
      bootstrap.Offcanvas.getOrCreateInstance(oc).hide();
      if (proxy) setTimeout(function () { proxy.click(); }, 350);
    });
  });

  /* ---------- Modifier une offre (préremplir le formulaire) ---------- */
  $$('[data-edit-offer]').forEach(function (b) {
    b.addEventListener('click', function () {
      var row = b.closest('[data-row]'); var f = $('#offerForm'); if (!row || !f) return;
      $('#offerFormTitle').textContent = 'Modifier l’offre';
      $('#offerSubmit span').textContent = 'Enregistrer les modifications';
      $('#o_titre').value = row.getAttribute('data-titre'); $('#o_ville').value = row.getAttribute('data-ville'); $('#o_contrat').value = row.getAttribute('data-contrat'); $('#o_domaine').value = row.getAttribute('data-domaine');
      $('#o_desc').value = row.getAttribute('data-desc') || ''; f.setAttribute('data-toast', 'Offre modifiée');
      location.hash = 'nouvelle-offre';
    });
  });
  $$('[data-new-offer]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = $('#offerForm'); if (!f) return; f.reset(); f.classList.remove('was-validated');
      $('#offerFormTitle').textContent = 'Publier une offre'; $('#offerSubmit span').textContent = 'Publier l’offre'; f.setAttribute('data-toast', 'Offre publiée');
    });
  });
  $$('[data-cancel-form]').forEach(function (b) { b.addEventListener('click', function () { location.hash = 'offres'; }); });
})();
