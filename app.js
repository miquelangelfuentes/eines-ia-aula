/* Carrega la base del lloc, l'acompanyant visual i, a la pàgina inicial, l'actualització del qüestionari de punt de partida. */
(() => {
  const loadScript = (src, onload) => {
    const script = document.createElement('script');
    script.src = src;
    if (onload) script.onload = onload;
    script.onerror = () => console.error(`No s’ha pogut carregar ${src}`);
    document.head.appendChild(script);
  };

  const loadStyle = (href) => {
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  };

  loadStyle('companion.css?v=20261102e');

  loadScript('app-base.js?v=20261031', () => {
    loadScript('companion-core.js?v=20261109b', () => {
      loadScript('companion-subsection-comments.js?v=20261109a', () => {
        loadScript('companion-scroll-comments.js?v=20261109b');
      });
    });

    const start = () => {
      if (!document.getElementById('diagnostic-quiz-section')) return;
      loadScript('quiz-refresh.js?v=20261031', () => {
        loadScript('quiz-score-label.js?v=20261031');
      });
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
      start();
    }
  });
})();

// Cerca global
;(() => {
  const main = document.querySelector('main');
  if (!main) return;
  const host = document.createElement('div');
  host.style.cssText = 'grid-column:1/-1;width:100%;margin:1rem auto;max-width:70rem';
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    @media print { :host {display:none!important} }
    form{display:flex;align-items:center;border:1px solid currentColor;border-radius:.75rem;padding:0 .9rem;gap:.7rem}
    input,button{background:transparent;color:inherit;font:inherit;border:none;min-height:46px}
    input{flex:1;min-width:0;width:100%;font-size:1rem}
    input::placeholder{color:inherit;opacity:.8}
    button{cursor:pointer}form:focus-within{outline:2px solid currentColor;outline-offset:2px}
    input:focus{outline:none}
    section{max-height:50vh;overflow:auto}
    a,button.result{display:block;text-align:left;width:100%;box-sizing:border-box;color:inherit;text-decoration:none;padding:.75rem;border-bottom:1px solid #8886}
    :is(a,button):hover strong{text-decoration:underline}
    small{display:block;overflow-wrap:anywhere;line-height:1.5}
    output:not(:empty){display:block;padding:.6rem;font-size:.9rem}
  </style><form role="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
  <input type="search" aria-label="Cerca a tot el web" placeholder="Cerca a tot el web…" autocomplete="off"></form>
  <output aria-live="polite"></output><section aria-label="Resultats"></section>`;
  main.prepend(host);
  const input = root.querySelector('input'), status = root.querySelector('output'), list = root.querySelector('section');
  const norm = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/’/g,"'");
  const data = [];
  function add(title, body, target) {
    body = body.replace(/\s+/g,' ').trim();
    data.push({title,body,target,key:norm(title+' '+body)});
  }
  let pending = false, failed = false;
  const selector = 'h1,h2,h3,h4';
  main.querySelectorAll(selector).forEach((h,i) => {
    if (!h.id) h.id = 'cerca-'+i;
    if ('#'+h.id === location.hash) {
      for(let p=h.parentElement;p;p=p.parentElement) if(p.tagName==='DETAILS') p.open=true;
      requestAnimationFrame(()=>h.scrollIntoView({block:'center'}));
    }
  });
  let started = false;
  function prepare() {
    if (started) return;
    started = pending = true;
    Promise.all(["bloc1-marc.html","index.html","bloc2-antigravity.html","bloc3-github.html","bloc4-pages-sites.html","bloc5-llicencies.html","bloc6-recursos-visuals.html","bloc7-bones-practiques.html","bloc8-verificacio.html","bloc9-per-continuar-explorant.html","credits.html"].map(async path => {
      try {
        const response = await fetch(path);
        if (!response.ok) throw Error();
        const doc = new DOMParser().parseFromString(await response.text(),'text/html');
        const page = doc.querySelector('main');
        const name = doc.querySelector('h1')?.textContent.trim() || doc.title;
        let title = name, body = '', url = path, index = 0;
        function save() { if (body.trim() || url!==path) add(title,body,url); }
        for(const node of page.querySelectorAll(selector+',p,li,dt,dd,summary,td,th,blockquote,pre')) {
          if(node.matches(selector)) {
            save();
            const heading = node.textContent.trim();
            title = heading===name ? name : name+' · '+heading;
            url = path+'#'+(node.id || 'cerca-'+index);
            index++;
            body = '';
          } else if(!node.parentElement.closest('li,blockquote,td,dd')) body += ' '+node.textContent;
        }
        save();
      } catch { failed = true; }
    })).then(()=>{pending=false; search();});
  }
  function search() {
    list.replaceChildren();
    const q = norm(input.value.trim());
    if (!q) { status.textContent = ''; return; }
    prepare();
    const words = q.split(/\s+/);
    const hits = data.filter(x => words.every(w => x.key.includes(w)))
      .sort((a,b) => Number(norm(b.title).includes(q))-Number(norm(a.title).includes(q)));
    status.textContent = pending ? 'Cercant…' : (hits.length === 1 ? '1 resultat' : hits.length ? hits.length+' resultats' : 'Cap resultat. Proveu altres paraules.') + (failed ? ' No s’han pogut consultar totes les pàgines.' : '');
    for (const {title,body,target} of hits) {
      const link = document.createElement(typeof target === 'string' ? 'a' : 'button');
      if (typeof target === 'string') link.href = target;
      link.className = 'result';
      const label = document.createElement('strong'), snippet = document.createElement('small');
      label.textContent = title;
      const start = Math.max(0,norm(body).indexOf(words[0])-45);
      snippet.textContent = (start?'…':'')+body.slice(start,start+155)+(body.length>start+155?'…':'');
      link.append(label,snippet);
      link.onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        input.value = '';
        search();
        if (typeof target === 'function') target();
        else if (target === location.hash) navigate();
      };
      list.append(link);
    }
    list.scrollTop = 0;
  }
  input.oninput = search;
  root.querySelector('form').onsubmit = e => { e.preventDefault(); list.firstChild?.click(); };
  root.onkeydown = e => { if(e.key==='Escape'){input.value='';search();input.focus();} };
})();
