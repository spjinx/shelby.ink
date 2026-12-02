/* Keeps the commit graphs on case-study pages live.
   Each graph is drawn into the page as a snapshot, so it shows at once and without scripts.
   A figure marked data-repo="owner/name" data-branch="main" is then brought up to date:
     1. New dots: asks GitHub for the latest commits and adds a dot for any the snapshot
        does not have yet, joined to its parent.
     2. Branches: lists the repository's branches in a menu. Choosing one shows that branch's
        latest commits underneath and rings their dots in the graph.
   GitHub limits anonymous requests, so answers are kept for ten minutes per browser tab,
   and if GitHub cannot be reached the snapshot simply stays as it is. */
(function () {
  var NS = 'http://www.w3.org/2000/svg', KEEP_MS = 10 * 60 * 1000;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function day(iso) { var d = new Date(iso); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }

  function ask(path) {                                   // GET from the GitHub API, remembered for a while
    var key = 'gh:' + path, saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(key)); } catch (e) {}
    if (saved && Date.now() - saved.at < KEEP_MS) return Promise.resolve(saved.rows);
    return fetch('https://api.github.com/repos/' + path, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rows) { try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), rows: rows })); } catch (e) {} return rows; });
  }
  function tidy(r) {
    return { sha: r.sha.slice(0, 7), url: r.html_url, date: r.commit.author.date, author: r.commit.author.name,
             message: r.commit.message.split('\n')[0], parents: r.parents.map(function (p) { return p.sha.slice(0, 7); }) };
  }

  [].forEach.call(document.querySelectorAll('figure.diagram[data-repo]'), function (fig) {
    var repo = fig.getAttribute('data-repo'), branch = fig.getAttribute('data-branch') || 'main';
    var svg = fig.querySelector('svg.uml');
    if (!svg) return;
    function dot(sha) { return svg.querySelector('.uml-pick[data-name="' + sha + '"]'); }

    var status = document.createElement('p');
    status.className = 'note';
    var panel = document.createElement('div');
    panel.className = 'branch-view';
    fig.parentNode.insertBefore(panel, fig.nextSibling);
    fig.parentNode.insertBefore(status, panel);

    // ---- 1. add dots for commits newer than the snapshot
    function addNew(commits) {
      var fresh = commits.filter(function (c) { return !dot(c.sha); }).reverse();        // oldest first
      var all = svg.querySelectorAll('.uml-pick');
      if (!fresh.length || !all.length) { status.textContent = 'Live from GitHub: up to date.'; return; }
      var maxX = 0, baseY = Infinity;
      [].forEach.call(all, function (d) { maxX = Math.max(maxX, +d.getAttribute('cx')); baseY = Math.min(baseY, +d.getAttribute('cy')); });
      var box = svg.viewBox.baseVal, total = +svg.getAttribute('data-full-width') || box.width, step = 14;
      fresh.forEach(function (c, i) {
        var x = maxX + step * (i + 1), from = c.parents.map(dot).filter(Boolean)[0];
        if (from) {
          var line = document.createElementNS(NS, 'path');
          line.setAttribute('class', 'git-line');
          line.setAttribute('d', 'M' + from.getAttribute('cx') + ' ' + from.getAttribute('cy') + ' L' + x + ' ' + baseY);
          svg.insertBefore(line, svg.querySelector('.uml-pick'));
        }
        var circle = document.createElementNS(NS, 'circle');
        circle.setAttribute('class', 'uml-pick ' + (c.author.indexOf('Shelby') === 0 ? 'me' : 'a2') + ' fresh');
        circle.setAttribute('cx', x); circle.setAttribute('cy', baseY); circle.setAttribute('r', 4.2);
        circle.setAttribute('data-name', c.sha);
        circle.setAttribute('data-info', day(c.date) + '|' + c.author + '|' + c.message);
        svg.appendChild(circle);
      });
      total = Math.max(total, maxX + step * fresh.length + 18);
      svg.setAttribute('data-full-width', total);
      svg.dispatchEvent(new CustomEvent('uml-resize', { detail: { width: total, showEnd: true } }));
      status.textContent = 'Live from GitHub: ' + fresh.length + ' new commit' + (fresh.length === 1 ? '' : 's') + ' added since this page was built.';
    }

    // ---- 2. branch menu and that branch's latest commits
    function showBranch(name) {
      ask(repo + '/commits?per_page=8&sha=' + encodeURIComponent(name)).then(function (rows) {
        var commits = rows.map(tidy), list = document.createElement('ol');
        list.className = 'commit-list';
        [].forEach.call(svg.querySelectorAll('.uml-pick.ring'), function (d) { d.classList.remove('ring'); });
        commits.forEach(function (c) {
          var d = dot(c.sha); if (d) d.classList.add('ring');
          var li = document.createElement('li'), when = document.createElement('p'), body = document.createElement('div');
          when.className = 'when'; when.textContent = day(c.date);
          var link = document.createElement('a'); link.href = c.url; link.textContent = c.message;
          var title = document.createElement('p'); title.appendChild(link);
          var who = document.createElement('p'); who.className = 'meta'; who.textContent = c.author + ' · ' + c.sha;
          body.appendChild(title); body.appendChild(who); li.appendChild(when); li.appendChild(body); list.appendChild(li);
        });
        var old = panel.querySelector('.commit-list'); if (old) panel.removeChild(old);
        panel.appendChild(list);
      }).catch(function () {});
    }
    function branchMenu(rows) {
      if (!rows.length) return;
      var id = 'branch-' + repo.replace(/\W/g, '-');
      var label = document.createElement('label'); label.setAttribute('for', id); label.textContent = 'Latest commits on branch ';
      var pick = document.createElement('select'); pick.id = id; pick.className = 'branch-pick';
      var names = rows.map(function (b) { return b.name; });
      names.sort(function (a, b) { return (b === branch) - (a === branch) || a.localeCompare(b); });
      names.forEach(function (n) { var o = document.createElement('option'); o.value = n; o.textContent = n; pick.appendChild(o); });
      pick.addEventListener('change', function () { showBranch(pick.value); });
      var row = document.createElement('p'); row.appendChild(label); row.appendChild(pick);
      panel.appendChild(row);
      showBranch(names[0]);
    }

    function start() {
      ask(repo + '/commits?per_page=100&sha=' + encodeURIComponent(branch)).then(function (rows) { addNew(rows.map(tidy)); }).catch(function () {});
      ask(repo + '/branches?per_page=100').then(branchMenu).catch(function () {});
    }
    if (document.readyState === 'complete') start(); else addEventListener('load', start);
  });
})();
