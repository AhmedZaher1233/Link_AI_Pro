// page-text.js — skill 9 (link-qc-9-check-spelling-and-grammar-arabic-english)
//
// The one read of a page during the fallback crawl. Loaded by playwright-cli:
//   {pw} -s={session} --raw run-code --filename=<this file>
// It only READS the current page: no click, no navigation, no storage, no file, no network.
//
// Before the first page, the run sets what to read (kept in memory on the session's page object):
//   {pw} -s={session} run-code "async page => { page.__qc9 = { lang: 'ar', seen: new Map(), links: new Set() }; return 'ok' }"
//   lang: 'ar' (strings with an Arabic letter) · 'en' (Latin letters and no Arabic letter) · 'both'
// Without it the file reads both scripts.
//
// Result (one JSON line):
//   url, title, lang, dir     the page
//   new    [[id, kind, script, text], …]   strings not returned before in this session — these are the ones to check
//   again  [id, …]                         strings returned on an earlier page that are on this page too (for the counts)
//   links  [url, …]                        same-origin page links not returned before (no "#" part, no file downloads)
//   other  n                               strings in the script that was not asked for (a note for the report, never findings)
//   truncated true                         more than MAX new strings on this page — the rest was not returned
//
// kind: title · heading · navigation · button · link · label · placeholder · message · validation · body
async page => {
  const MAX = 600;
  const st = page.__qc9 || (page.__qc9 = { lang: 'both', seen: new Map(), links: new Set() });

  const data = await page.evaluate(() => {
    const AR = /[\u0600-\u06FF]/;
    const LATIN = /[A-Za-z]/;
    const UNIT = 'a,button,label,summary,option,li,td,th,dt,dd,[role=button],[role=link],[role=menuitem],[role=tab],[role=option]';
    const SKIP = 'script,style,noscript,template,code,pre,svg,[aria-hidden=true]';
    const inline = (e) => { const d = getComputedStyle(e).display; return d === 'inline' || d === 'contents'; };
    const ownText = (e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.nodeValue.trim() !== '');
    const visible = (e) => (e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true }) : e.offsetParent !== null);
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const kindOf = (e) => {
      if (e.closest('h1,h2,h3,h4,h5,h6,[role=heading]')) return 'heading';
      if (e.closest('button,[role=button],summary,input[type=submit],input[type=button]')) return 'button';
      if (e.closest('nav,[role=navigation],[role=menu],[role=menubar],[role=tablist]')) return 'navigation';
      if (e.closest('.invalid-feedback,.field-error,.error-message,.validation-message,[id$="-error"]')) return 'validation';
      if (e.closest('[role=alert],[role=status],[role=alertdialog]')) return 'message';
      if (e.closest('a,[role=link]')) return 'link';
      if (e.closest('label,legend,th,caption,dt')) return 'label';
      return 'body';
    };
    // The phrase a text node belongs to: climb through inline wrappers, so a sentence with a bold word or a
    // link inside stays one string; stop at a link / button / list item that is not part of running text.
    const phraseRoot = (e) => {
      while (e.parentElement && e !== document.body && inline(e)) {
        if (e.matches(UNIT) && !ownText(e.parentElement)) break;
        e = e.parentElement;
      }
      return e;
    };
    const mixed = (e) => Array.from(e.children).some((c) => !inline(c) && clean(c.innerText) !== '');

    const items = [];
    const push = (kind, raw) => { const t = clean(raw); if (t.length >= 2) items.push([kind, t]); };

    push('title', document.title);
    const done = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (!parent || node.nodeValue.trim() === '' || parent.closest(SKIP) || !visible(parent)) continue;
      const root = phraseRoot(parent);
      if (mixed(root)) { push(kindOf(parent), node.nodeValue); continue; }
      if (done.has(root)) continue;
      done.add(root);
      push(kindOf(root), root.innerText);
    }
    for (const e of document.querySelectorAll('[placeholder]')) if (visible(e)) push('placeholder', e.getAttribute('placeholder'));
    for (const e of document.querySelectorAll('img[alt],[aria-label],[title]')) {
      if (e.closest(SKIP) || !visible(e)) continue;
      for (const a of ['alt', 'aria-label', 'title']) if (e.hasAttribute(a)) push(e.closest('button,[role=button]') ? 'button' : 'label', e.getAttribute(a));
    }
    for (const e of document.querySelectorAll('input[type=submit],input[type=button]')) if (visible(e)) push('button', e.value);

    const NOT_PAGES = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.zip', '.rar', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.ico', '.css', '.js', '.json', '.xml', '.txt', '.csv', '.mp4', '.mp3', '.woff', '.woff2', '.ttf'];
    const links = [];
    for (const a of document.querySelectorAll('a[href]')) {
      let u;
      try { u = new URL(a.href, location.href); } catch { continue; }
      if (u.origin !== location.origin || (u.protocol !== 'http:' && u.protocol !== 'https:')) continue;
      if (a.hasAttribute('download')) continue;
      const p = u.pathname.toLowerCase();
      if (NOT_PAGES.some((x) => p.endsWith(x))) continue;
      u.hash = '';
      links.push(u.href);
    }
    return {
      url: location.href.split('#')[0], title: document.title, lang: document.documentElement.lang || '', dir: document.documentElement.dir || getComputedStyle(document.documentElement).direction,
      items: items.map(([k, t]) => [k, AR.test(t) ? 'ar' : LATIN.test(t) ? 'en' : '', t]).filter((x) => x[1] !== ''),
      links,
    };
  });

  const out = { url: data.url, title: data.title, lang: data.lang, dir: data.dir, new: [], again: [], links: [], other: 0 };
  const onPage = new Set();
  for (const [kind, script, text] of data.items) {
    if (st.lang !== 'both' && script !== st.lang) { out.other++; continue; }
    const key = kind + '|' + text;
    if (onPage.has(key)) continue;
    onPage.add(key);
    if (st.seen.has(key)) { out.again.push(st.seen.get(key)); continue; }
    if (out.new.length >= MAX) { out.truncated = true; continue; }
    const id = st.seen.size + 1;
    st.seen.set(key, id);
    out.new.push([id, kind, script, text]);
  }
  st.links.add(data.url);
  for (const u of data.links) if (!st.links.has(u)) { st.links.add(u); out.links.push(u); }
  return out;
}
