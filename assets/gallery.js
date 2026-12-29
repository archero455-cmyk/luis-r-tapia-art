(function(){"use strict";
  function ready(){
    document.querySelectorAll('[data-year]').forEach(el=>el.textContent=String(new Date().getFullYear()));
    const menu=document.querySelector('.menu-toggle'),mobile=document.querySelector('.mobile-nav');
    if(menu&&mobile){menu.addEventListener('click',()=>{const show=mobile.hidden;mobile.hidden=!show;menu.setAttribute('aria-expanded',String(show));});mobile.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mobile.hidden=true;menu.setAttribute('aria-expanded','false');}));}
    const filters=[...document.querySelectorAll('[data-filter]')], cards=[...document.querySelectorAll('.art-card')], search=document.getElementById('art-search');
    const groups = [...document.querySelectorAll(".series")];
    let selected='all';
    const normalize = value => value.toLowerCase().replace(/['’]/g, "").trim();
    function refresh() {
      const term = normalize(search?.value || "");
      const grid = document.getElementById("art-grid");
      if (!grid) return;
      grid.classList.toggle("searching", Boolean(term));
      let count = 0;
      for (const card of cards) {
        const match = selected === "all" || card.dataset.category === selected;
        card.hidden = !match || !normalize(card.dataset.search).includes(term);
        if (!card.hidden) count++;
      }
      for (const group of groups) {
        const total = group.querySelectorAll(".art-card:not([hidden])").length;
        group.hidden = total === 0;
        group.querySelector(".series-count").textContent = total === 1 ? "1 painting" : total + " paintings";
      }
      document.getElementById("no-results").hidden = count !== 0;
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    filters.forEach(f=>f.addEventListener('click',()=>{selected=f.dataset.filter;filters.forEach(x=>{const active=x===f;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});refresh();}));
    search?.addEventListener('input',refresh);
    // Collection links show the full collection even if a filter hid only some works.
    function revealCollection(hash) {
      const group = groups.find(section => "#" + section.id === hash);
      if (!group?.querySelector(".art-card[hidden]")) return;
      search.value = "";
      filters.find(button => button.dataset.filter === "all").click();
      group.scrollIntoView();
    }
    document.querySelectorAll(".series-nav a").forEach(link => {
      link.addEventListener("click", () => revealCollection(link.hash));
    });
    window.addEventListener("hashchange", () => revealCollection(location.hash));
    revealCollection(location.hash);
    // PayPal identifiers are the original, painting-specific IDs previously supplied by the artist.
    if(window.cartPaypal){
      try{window.cartPaypal.Cart({id:'pp-view-cart'});}catch(e){console.warn('PayPal cart initialization:',e);}
      const ids=new Set([...document.querySelectorAll('paypal-add-to-cart-button[data-id]')].map(el=>el.dataset.id));
      ids.forEach(id=>{try{window.cartPaypal.AddToCart({id});}catch(e){console.warn('PayPal artwork button:',id,e);}});
    } else {console.warn('PayPal script was not loaded. Ensure the visitor is online and content blockers allow PayPal.');}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

// Resolve both gallery and individual artwork pages from this script's URL.
if (document.currentScript?.src && !document.getElementById('sofia-script')) {
  const assistant = document.createElement('script');
  assistant.id = 'sofia-script';
  assistant.src = new URL('sofia.js', document.currentScript.src).href;
  document.head.append(assistant);
}
