/* Bref QC — statistiques, consentement et publicité.
   Tout est DÉSACTIVÉ tant que les emplacements ci-dessous sont vides.
   Pour activer un outil, remplacez la valeur vide par le vrai identifiant fourni par le service.
   Ne mettez jamais un faux identifiant : laissez "" pour garder l'outil désactivé. */
(function () {
  "use strict";

  var CONFIG = {
    /* ---- Statistiques SANS témoins (aucun consentement requis) ---- */
    // GoatCounter : le code du site, ex. "brefqc" pour https://brefqc.goatcounter.com
    goatcounter: "",          // EMPLACEMENT — code GoatCounter
    // Cloudflare Web Analytics : le jeton (« token ») du bout de code fourni par Cloudflare
    cloudflareToken: "",      // EMPLACEMENT — jeton Cloudflare Web Analytics

    /* ---- Outils AVEC témoins (chargés seulement si le lecteur accepte) ---- */
    // Google Analytics 4 : l'identifiant de mesure, ex. "G-XXXXXXXXXX"
    ga4: "",                  // EMPLACEMENT — identifiant GA4

    /* ---- Publicité ---- */
    // Régie : "" (aucune, rien n'est affiché) ou "adsense"
    pubRegie: "",             // EMPLACEMENT — nom de la régie
    // Google AdSense : l'identifiant d'éditeur, ex. "ca-pub-0000000000000000"
    adsenseClient: "",        // EMPLACEMENT — identifiant éditeur AdSense
    adsenseSlotArticle: "",   // EMPLACEMENT — numéro du bloc d'annonce « article »
    adsenseSlotAccueil: ""    // EMPLACEMENT — numéro du bloc d'annonce « accueil »
  };

  /* Aperçu local seulement : ajouter ?apercu-pub à l'adresse pour voir où iraient les pubs.
     Ne s'active jamais sur le site en ligne (brefqc.github.io). */
  var apercu = /[?&]apercu-pub\b/.test(location.search) &&
    (location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));

  var CLE = "brefqc-consentement";

  function rempli(v) { return typeof v === "string" && v.trim() !== "" && !/X{4,}|0{8,}|A_FOURNIR|EMPLACEMENT/i.test(v); }
  function lireChoix() { try { return localStorage.getItem(CLE); } catch (e) { return null; } }
  function ecrireChoix(v) { try { localStorage.setItem(CLE, v); } catch (e) {} }

  function chargerScript(src, attrs) {
    var s = document.createElement("script");
    s.async = true; s.src = src;
    for (var k in (attrs || {})) s.setAttribute(k, attrs[k]);
    document.head.appendChild(s);
    return s;
  }

  /* Statistiques sans témoins : chargées directement, seulement si un identifiant est fourni. */
  function statsSansTemoins() {
    if (rempli(CONFIG.goatcounter)) {
      chargerScript("https://gc.zgo.at/count.js", { "data-goatcounter": "https://" + CONFIG.goatcounter.trim() + ".goatcounter.com/count" });
    }
    if (rempli(CONFIG.cloudflareToken)) {
      chargerScript("https://static.cloudflareinsights.com/beacon.min.js", { "data-cf-beacon": JSON.stringify({ token: CONFIG.cloudflareToken.trim() }) });
    }
  }

  var ga4Actif = rempli(CONFIG.ga4);
  var pubActive = CONFIG.pubRegie === "adsense" && rempli(CONFIG.adsenseClient);
  var demandeConsentement = ga4Actif || pubActive;

  function chargerGA4() {
    if (!ga4Actif || window.__brefqcGA4) return;
    window.__brefqcGA4 = true;
    var id = CONFIG.ga4.trim();
    chargerScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id));
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", id);
  }

  function afficherPubs() {
    var blocs = document.querySelectorAll("[data-annonce]");
    for (var i = 0; i < blocs.length; i++) {
      var b = blocs[i];
      if (apercu && !pubActive) {
        b.hidden = false; b.classList.add("apercu");
        b.innerHTML = '<span class="annonce-mention">Emplacement publicitaire (aperçu local)</span>';
        continue;
      }
      if (!pubActive) continue;
      var slot = b.getAttribute("data-annonce") === "accueil" ? CONFIG.adsenseSlotAccueil : CONFIG.adsenseSlotArticle;
      if (!rempli(slot)) continue;
      b.hidden = false;
      b.innerHTML = '<span class="annonce-mention">Publicité</span>' +
        '<ins class="adsbygoogle" style="display:block" data-ad-client="' + CONFIG.adsenseClient.trim() +
        '" data-ad-slot="' + slot.trim() + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    }
    if (pubActive && !window.__brefqcAds) {
      window.__brefqcAds = true;
      chargerScript("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(CONFIG.adsenseClient.trim()), { crossorigin: "anonymous" });
    }
  }

  /* Bannière de consentement (loi 25) : seulement si un outil avec témoins est activé. */
  function banniere(forcer) {
    if (!demandeConsentement) return;
    var choix = lireChoix();
    if (choix && !forcer) return;
    if (document.querySelector(".consentement")) return;
    var d = document.createElement("div");
    d.className = "consentement";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-live", "polite");
    d.setAttribute("aria-label", "Choix sur les témoins");
    d.innerHTML =
      '<div class="wrap consentement-in">' +
      '<p>Bref QC aimerait utiliser des témoins (cookies) pour ' +
      (ga4Actif && pubActive ? 'mesurer l’audience du site et afficher de la publicité' : ga4Actif ? 'mesurer l’audience du site' : 'afficher de la publicité') +
      '. Rien n’est activé sans votre accord. <a href="temoins.html">En savoir plus</a></p>' +
      '<div class="consentement-boutons">' +
      '<button type="button" class="bouton" data-choix="accepte">Accepter</button>' +
      '<button type="button" class="bouton clair" data-choix="refuse">Refuser</button>' +
      '</div></div>';
    d.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-choix]");
      if (!b) return;
      var v = b.getAttribute("data-choix");
      ecrireChoix(v);
      d.remove();
      if (v === "accepte") appliquer("accepte");
      else if (window.__brefqcGA4 || window.__brefqcAds) location.reload();
    });
    document.body.appendChild(d);
  }

  function appliquer(choix) {
    if (choix !== "accepte") return;
    chargerGA4();
    afficherPubs();
  }

  function lienGerer() {
    if (!demandeConsentement) return;
    var cols = document.querySelectorAll("footer.site .colonnes > div");
    for (var i = 0; i < cols.length; i++) {
      var h = cols[i].querySelector("h3");
      if (h && /Infos/.test(h.textContent)) {
        var li = document.createElement("li");
        li.innerHTML = '<a href="temoins.html" data-gerer-temoins>Gérer les témoins</a>';
        cols[i].querySelector("ul").appendChild(li);
      }
    }
    document.addEventListener("click", function (ev) {
      var a = ev.target.closest("[data-gerer-temoins]");
      if (!a) return;
      ev.preventDefault();
      banniere(true);
    });
  }

  /* Partage d'article : liens réels, sans script de réseau social. */
  function partage() {
    var blocs = document.querySelectorAll("p.partage");
    if (!blocs.length) return;
    var canon = document.querySelector('link[rel="canonical"]');
    var url = canon ? canon.href : location.href.split("#")[0];
    var titre = document.title.replace(/ — Bref QC$/, "");
    var u = encodeURIComponent(url), t = encodeURIComponent(titre);
    for (var i = 0; i < blocs.length; i++) {
      var p = blocs[i];
      p.innerHTML = '<span>Partager :</span>' +
        '<a href="https://www.facebook.com/sharer/sharer.php?u=' + u + '" target="_blank" rel="noopener noreferrer">Facebook</a>' +
        '<a href="https://www.reddit.com/submit?url=' + u + '&title=' + t + '" target="_blank" rel="noopener noreferrer">Reddit</a>' +
        '<a href="mailto:?subject=' + t + '&body=' + u + '">Courriel</a>' +
        '<button type="button" class="copier" data-url="' + url.replace(/"/g, "&quot;") + '">Copier le lien</button>';
    }
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest("p.partage button.copier");
      if (!b) return;
      var fini = function () { var avant = "Copier le lien"; b.textContent = "Lien copié"; setTimeout(function () { b.textContent = avant; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.getAttribute("data-url")).then(fini, function () {});
      else { var z = document.createElement("textarea"); z.value = b.getAttribute("data-url"); document.body.appendChild(z); z.select(); try { document.execCommand("copy"); fini(); } catch (e) {} z.remove(); }
    });
  }

  function demarrer() {
    statsSansTemoins();
    partage();
    if (apercu) afficherPubs();
    if (!demandeConsentement) return;
    lienGerer();
    var choix = lireChoix();
    if (choix === "accepte") appliquer(choix);
    else if (!choix) banniere(false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})();
