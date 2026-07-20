(function () {
  'use strict';

  /* ----------------------------------------------------------------------
     0. Constants & tiny utilities
  ---------------------------------------------------------------------- */

  var TODAY = new Date(2026, 6, 20, 9, 0, 0); // "current" date for the demo
  var DAY_MS = 24 * 60 * 60 * 1000;
  var HISTORY_LIMIT = 40;

  var PALETTE = ['info', 'sage', 'gold', 'chaff', 'danger', 'ink-soft'];

  var uidCounter = 1;
  function uid(prefix) { return (prefix || 'e') + (uidCounter++); }

  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function pick(arr) { return arr[randInt(0, arr.length - 1)]; }
  function pickWeighted(items, weightKey) {
    var total = items.reduce(function (s, i) { return s + i[weightKey]; }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < items.length; i++) {
      r -= items[i][weightKey];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function h(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function daysAgo(n, hour, min) {
    var d = new Date(TODAY.getTime() - n * DAY_MS);
    d.setHours(hour != null ? hour : randInt(7, 22), min != null ? min : randInt(0, 59), 0, 0);
    return d;
  }

  function fmtDate(d) {
    var sameDay = d.toDateString() === TODAY.toDateString();
    if (sameDay) {
      var h24 = d.getHours(), m = d.getMinutes();
      var ampm = h24 >= 12 ? 'PM' : 'AM';
      var h12 = h24 % 12; if (h12 === 0) h12 = 12;
      return h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + ampm;
    }
    var diffDays = Math.round((TODAY - d) / DAY_MS);
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    if (diffDays > 0 && diffDays < 7) return days[d.getDay()];
    var s = months[d.getMonth()] + ' ' + d.getDate();
    if (d.getFullYear() !== TODAY.getFullYear()) s += ', ' + d.getFullYear();
    return s;
  }

  function fmtDateLong(d) {
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  }

  var toastTimer = null;
  function showToast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ----------------------------------------------------------------------
     1. Content library — fillers used to generate believable demo email
  ---------------------------------------------------------------------- */

  var NAMES = ['Priya Shah', 'David Chen', 'Marcus Ibe', 'Lena Ostrowski', 'John Hawes', 'Tom Baird', 'Aisha Karim', 'Noah Petrov'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July'];
  var GAMES = ['Hollow Keep', 'Starfall Tactics', 'Riftbound', 'Voxel Farm', 'Nightshift City', 'Cobalt Drift'];
  var LS_PRODUCTS = ['TrueSeq DNA Library Kit', 'Vanquish Neo UHPLC System', 'Countess 3 Cell Counter', 'SureBeads Protein A Magnetic Beads'];
  var AMZ_ITEMS = ['a stainless steel water bottle', 'wireless earbuds', 'a standing desk mat', 'a 4-pack of AA batteries', 'a cast iron skillet'];
  var REPOS = ['caraway/mail-core', 'caraway/design-tokens', 'oss/react-table', 'oss/flow-charts'];
  var BADGES = ['7-Day Streak', 'Grammar Guru', 'Legendary', 'Sharpshooter'];

  function rndSubjectId() { return randInt(10000, 99999); }

  var CONTENT_LIB = {
    'Message': function (s) {
      var p = pick(NAMES);
      return {
        subject: 'New message from ' + p,
        preview: 'Hi — following up on what we discussed, do you have a minute this week?',
        body: 'Hi,\n\nFollowing up on what we discussed — do you have some time this week to connect? I would love to hear your thoughts before the deadline.\n\nBest,\n' + p
      };
    },
    'Connection invite': function (s) {
      var p = pick(NAMES);
      return {
        subject: p + ' wants to connect on LinkedIn',
        preview: 'I would like to add you to my professional network.',
        body: p + ' would like to add you to their professional network on LinkedIn.\n\n"I came across your profile and think we should connect — always good to grow the network."'
      };
    },
    'Job recommendation': function (s) {
      return {
        subject: 'New jobs matching your profile',
        preview: 'Senior Product Analyst and 12 other roles picked for you',
        body: 'Based on your profile, here are roles you might like:\n\n- Senior Product Analyst, Remote\n- Data Scientist II, Boston MA\n- Research Associate, Cambridge MA\n\nSee 12 more matches in your feed.'
      };
    },
    'Job alert': function (s) {
      var q = pick(['lab technician', 'data analyst', 'product manager', 'research scientist']);
      return {
        subject: 'Job alert: ' + randInt(3, 24) + ' new jobs for "' + q + '"',
        preview: 'New roles matching your saved search were just posted.',
        body: 'New roles matching your saved search "' + q + '" were posted in the last 24 hours. Update your alert preferences any time.'
      };
    },
    'Webinar': function (s) {
      var topic = pick(['Advances in Single-Cell Sequencing', 'Optimizing UHPLC Workflows', 'Cold-Chain Sample Integrity', 'CRISPR Screening at Scale']);
      return {
        subject: 'Upcoming webinar: ' + topic,
        preview: 'Join our scientists live — registration closes soon.',
        body: 'Join us for a live session on "' + topic + '" featuring our senior application scientists. Registration closes soon and space is limited.\n\nDate: ' + pick(MONTHS) + ' ' + randInt(1, 28) + ', 11:00 AM ET'
      };
    },
    'Product ad': function (s) {
      var prod = pick(LS_PRODUCTS);
      return {
        subject: 'New: ' + prod + ' now available',
        preview: 'Faster throughput, lower input requirements — see the specs.',
        body: 'Introducing the ' + prod + '. Faster throughput and lower sample input requirements than the previous generation. Request a quote or see full specs on our site.'
      };
    },
    'Order update': function (s) {
      var num = rndSubjectId();
      return {
        subject: 'Your order #' + num + ' has shipped',
        preview: 'Tracking is available — estimated delivery in 2-3 business days.',
        body: 'Good news — order #' + num + ' has shipped and is on its way. Estimated delivery in 2-3 business days. Track your shipment from your account dashboard.'
      };
    },
    'Newsletter': function (s) {
      return {
        subject: s.name + ' — ' + pick(MONTHS) + ' newsletter',
        preview: 'This month: product updates, community highlights, and more.',
        body: 'This month from ' + s.name + ': product updates, community highlights, and a look at what is coming next.'
      };
    },
    'Discount': function (s) {
      var g = pick(GAMES), pct = randInt(30, 75);
      return {
        subject: g + ' is ' + pct + '% off — ends soon',
        preview: 'One of your wishlisted titles just dropped in price.',
        body: g + ' is now ' + pct + '% off for a limited time. This sale ends in 48 hours, so grab it before the discount disappears.'
      };
    },
    'New release': function (s) {
      var g = pick(GAMES);
      return {
        subject: g + ' just released',
        preview: 'A title you follow is now available to play.',
        body: g + ' just launched and is now available. Early reviews highlight the atmosphere and combat systems.'
      };
    },
    'Wishlist alert': function (s) {
      var g = pick(GAMES);
      return {
        subject: 'A game on your wishlist is on sale',
        preview: g + ' dropped to its lowest price yet.',
        body: g + ', a title on your wishlist, just dropped to its lowest price yet. Sale ends soon.'
      };
    },
    'Receipt': function (s) {
      var g = pick(GAMES.concat(AMZ_ITEMS));
      var amt = (randInt(499, 5999) / 100).toFixed(2);
      return {
        subject: 'Your receipt — ' + g,
        preview: 'Total charged: $' + amt,
        body: 'Thank you for your purchase.\n\nItem: ' + g + '\nTotal charged: $' + amt + '\n\nThis purchase was made using your saved payment method.'
      };
    },
    'Order confirmation': function (s) {
      var item = pick(AMZ_ITEMS);
      return {
        subject: 'Order confirmed: ' + item,
        preview: 'We are preparing your order for shipment.',
        body: 'Your order for ' + item + ' is confirmed and being prepared for shipment. You will get a separate email once it ships.'
      };
    },
    'Shipping update': function (s) {
      return {
        subject: 'Your package has shipped',
        preview: 'Out for delivery estimate: ' + pick(MONTHS) + ' ' + randInt(1, 28),
        body: 'Your package is on its way. Estimated delivery is ' + pick(MONTHS) + ' ' + randInt(1, 28) + '. Track it any time from your orders page.'
      };
    },
    'Deal': function (s) {
      var item = pick(AMZ_ITEMS), pct = randInt(15, 60);
      return {
        subject: "Today's deal: " + item + ' — ' + pct + '% off',
        preview: 'Limited-time deal, while supplies last.',
        body: 'Today only: ' + item + ' is ' + pct + '% off. Limited-time deal, while supplies last.'
      };
    },
    'Recommendation': function (s) {
      var item = pick(AMZ_ITEMS);
      return {
        subject: 'Customers who bought similar items also liked this',
        preview: 'Picked for you based on recent browsing.',
        body: 'Based on ' + item + ' and your recent browsing, we think you might also like a few other picks. See your personalized recommendations.'
      };
    },
    'Security alert': function (s) {
      return {
        subject: '[Security] New sign-in to your account',
        preview: 'A new device signed in — was this you?',
        body: 'We noticed a new sign-in to your account from a device we do not recognize. If this was not you, secure your account immediately.'
      };
    },
    'PR notification': function (s) {
      var repo = pick(REPOS), num = randInt(100, 999);
      return {
        subject: '[' + repo + '] Pull request #' + num + ' opened',
        preview: 'Review requested on "Fix flaky snapshot tests"',
        body: 'A new pull request was opened in ' + repo + ':\n\n#' + num + ' — Fix flaky snapshot tests\n\nYour review has been requested.'
      };
    },
    'Sponsor update': function (s) {
      var p = pick(NAMES);
      return {
        subject: p + ' sponsored you for $5/month',
        preview: 'You have a new GitHub Sponsor!',
        body: p + ' just became a sponsor at $5/month. Thank them for supporting your open-source work.'
      };
    },
    'Streak reminder': function (s) {
      var n = randInt(3, 220);
      return {
        subject: "Don't lose your " + n + '-day streak!',
        preview: 'You have a few hours left to practice today.',
        body: 'You are on a ' + n + '-day streak! You have a few hours left today to keep it going — one quick lesson is all it takes.'
      };
    },
    'Achievement': function (s) {
      var b = pick(BADGES);
      return {
        subject: 'You earned the "' + b + '" badge!',
        preview: 'Nice work — keep it up.',
        body: 'Congratulations — you just earned the "' + b + '" badge. Keep practicing to unlock the next one.'
      };
    },
    'Promotion': function (s) {
      return {
        subject: 'Get Super — 40% off today only',
        preview: 'Unlock unlimited practice and no ads.',
        body: 'For today only, get 40% off Super: unlimited practice, no ads, and offline lessons. Offer expires at midnight.'
      };
    }
  };

  function genBlock(category, sender) {
    var gen = CONTENT_LIB[category] || function () {
      return { subject: category, preview: 'New update from ' + sender.name, body: 'New update from ' + sender.name + '.' };
    };
    var c = gen(sender);
    return { category: category, subject: c.subject, preview: c.preview, body: c.body };
  }

  /* ----------------------------------------------------------------------
     2. Seed data
  ---------------------------------------------------------------------- */

  var SENDER_DEFS = [
    {
      key: 'linkedin', name: 'LinkedIn', domain: 'linkedin.com', avatar: 'in',
      categories: [
        { name: 'Message', pct: 18, kind: 'signal' },
        { name: 'Connection invite', pct: 22, kind: 'noise' },
        { name: 'Job recommendation', pct: 30, kind: 'noise' },
        { name: 'Job alert', pct: 30, kind: 'noise' }
      ]
    },
    {
      key: 'thermofisher', name: 'Thermo Fisher Scientific', domain: 'thermofisher.com', avatar: 'TF',
      categories: [
        { name: 'Webinar', pct: 25, kind: 'noise' },
        { name: 'Product ad', pct: 35, kind: 'noise' },
        { name: 'Order update', pct: 15, kind: 'signal' },
        { name: 'Newsletter', pct: 25, kind: 'noise' }
      ]
    },
    {
      key: 'steam', name: 'Steam', domain: 'steampowered.com', avatar: 'St',
      categories: [
        { name: 'Discount', pct: 40, kind: 'noise' },
        { name: 'New release', pct: 20, kind: 'noise' },
        { name: 'Wishlist alert', pct: 20, kind: 'noise' },
        { name: 'Receipt', pct: 20, kind: 'signal' }
      ]
    },
    {
      key: 'amazon', name: 'Amazon', domain: 'amazon.com', avatar: 'Az',
      categories: [
        { name: 'Order confirmation', pct: 25, kind: 'signal' },
        { name: 'Shipping update', pct: 25, kind: 'signal' },
        { name: 'Deal', pct: 30, kind: 'noise' },
        { name: 'Recommendation', pct: 20, kind: 'noise' }
      ]
    },
    {
      key: 'github', name: 'GitHub', domain: 'github.com', avatar: 'Gh',
      categories: [
        { name: 'Security alert', pct: 15, kind: 'signal' },
        { name: 'PR notification', pct: 35, kind: 'signal' },
        { name: 'Newsletter', pct: 20, kind: 'noise' },
        { name: 'Sponsor update', pct: 30, kind: 'noise' }
      ]
    },
    {
      key: 'duolingo', name: 'Duolingo', domain: 'duolingo.com', avatar: 'Du',
      categories: [
        { name: 'Streak reminder', pct: 35, kind: 'noise' },
        { name: 'Achievement', pct: 15, kind: 'noise' },
        { name: 'Promotion', pct: 30, kind: 'noise' },
        { name: 'Newsletter', pct: 20, kind: 'noise' }
      ]
    }
  ];

  function buildSenders() {
    var senders = {};
    SENDER_DEFS.forEach(function (def, si) {
      var categories = def.categories.map(function (c, i) {
        return { name: c.name, pct: c.pct, kind: c.kind, color: PALETTE[(si + i) % PALETTE.length] };
      });
      var toggles = {};
      categories.forEach(function (c) { toggles[c.name] = true; });
      senders[def.key] = {
        key: def.key, name: def.name, domain: def.domain, avatar: def.avatar,
        categories: categories, toggles: toggles,
        unsubscribed: false, snoozedUntil: null, readBase: randInt(30, 78) / 100
      };
    });
    return senders;
  }

  function buildSubscriptionEmails(senders) {
    var emails = [];
    Object.keys(senders).forEach(function (key) {
      var sender = senders[key];
      var count = randInt(11, 17);
      for (var i = 0; i < count; i++) {
        var multi = Math.random() < 0.22 && sender.categories.length > 1;
        var cats = [];
        var first = pickWeighted(sender.categories, 'pct');
        cats.push(first.name);
        if (multi) {
          var second;
          do { second = pickWeighted(sender.categories, 'pct'); } while (second.name === first.name);
          cats.push(second.name);
        }
        var blocks = cats.map(function (c) { return genBlock(c, sender); });
        var age = Math.floor(Math.pow(Math.random(), 1.6) * 52);
        var date = daysAgo(age);
        var isRead = Math.random() < (sender.readBase + (age > 10 ? 0.15 : -0.1));
        emails.push({
          id: uid('m'),
          folder: 'inbox',
          isSubscription: true,
          senderKey: key,
          senderName: sender.name,
          senderDomain: sender.domain,
          avatar: sender.avatar,
          subject: blocks[0].subject,
          preview: blocks[0].preview,
          date: date,
          read: isRead,
          starred: false,
          snoozedUntil: null,
          revealedOverride: false,
          revealedBlockCats: [],
          blocks: blocks
        });
      }
    });
    return emails;
  }

  function buildGenericEmails() {
    var out = [];
    var personal = [
      { from: 'Priya Shah', subject: 'Re: Q3 planning doc', preview: 'Left a couple comments, mostly around timeline.', body: 'Hey — left a couple comments on the doc, mostly around the timeline for phase two. Can we sync tomorrow?', age: 0 },
      { from: 'David Chen', subject: 'Dinner this weekend?', preview: 'We were thinking Saturday around 7, let us know!', age: 1 },
      { from: 'Caraway Mail Team', subject: 'Welcome to Caraway Mail', preview: 'A few tips to get the most out of your inbox.', body: 'Welcome! Here are a few tips to get the most out of your inbox, including how subscription grouping works.', age: 3 },
      { from: 'John Hawes', subject: 'Paris 1874: The Impressionist Moment', preview: 'We saw this exhibit yesterday at the National Gallery, produced as a joint effort with the Musee d Orsay in Paris.Nice exploration not just of art history, but also, and very importantly to our current concerns, of its relations to social and political history. In a period of rapid change and strife, as, of course, we are now experiencing.', age: 5 },
      { from: 'Marcus Ibe', subject: 'Contract — signature needed', preview: 'One more signature needed before we can proceed.', age: 8 }
    ];
    personal.forEach(function (p) {
      out.push({
        id: uid('g'), folder: 'inbox', isSubscription: false,
        senderKey: null, senderName: p.from, senderDomain: '', avatar: p.from.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2),
        subject: p.subject, preview: p.preview, date: daysAgo(p.age),
        read: p.age > 2, starred: p.age === 5, snoozedUntil: null,
        revealedOverride: false, revealedBlockCats: [],
        blocks: [{ category: null, subject: p.subject, preview: p.preview, body: p.body || p.preview }]
      });
    });

    var sent = [
      { to: 'Priya Shah', subject: 'Re: Q3 planning doc', preview: 'Sounds good, will update the timeline today.', age: 0 },
      { to: 'Landlord', subject: 'Lease renewal question', preview: 'Quick question about the renewal terms.', age: 4 },
      { to: 'David Chen', subject: 'Re: Dinner this weekend?', preview: 'Saturday works, see you at 7!', age: 1 }
    ];
    sent.forEach(function (p) {
      out.push({
        id: uid('s'), folder: 'sent', isSubscription: false,
        senderKey: null, senderName: 'To: ' + p.to, senderDomain: '', avatar: 'Me',
        subject: p.subject, preview: p.preview, date: daysAgo(p.age),
        read: true, starred: false, snoozedUntil: null,
        revealedOverride: false, revealedBlockCats: [],
        blocks: [{ category: null, subject: p.subject, preview: p.preview, body: p.preview }]
      });
    });

    var drafts = [
      { subject: '(no subject)', preview: 'Hey, just wanted to check in about...', age: 0 },
      { subject: 'Feedback on proposal', preview: 'Thanks for sending this over — a few thoughts...', age: 2 }
    ];
    drafts.forEach(function (p) {
      out.push({
        id: uid('d'), folder: 'drafts', isSubscription: false,
        senderKey: null, senderName: 'Draft', senderDomain: '', avatar: '✎',
        subject: p.subject, preview: p.preview, date: daysAgo(p.age),
        read: true, starred: false, snoozedUntil: null,
        revealedOverride: false, revealedBlockCats: [],
        blocks: [{ category: null, subject: p.subject, preview: p.preview, body: p.preview }]
      });
    });

    var spam = [
      { from: 'Prize Notice', subject: "You've been selected — claim now", preview: 'Click below to claim your reward before it expires.', age: 2 },
      { from: 'Account Team', subject: 'Verify your account immediately', preview: 'Unusual activity detected, verify now to avoid suspension.', age: 6 }
    ];
    spam.forEach(function (p) {
      out.push({
        id: uid('sp'), folder: 'spam', isSubscription: false,
        senderKey: null, senderName: p.from, senderDomain: '', avatar: '!',
        subject: p.subject, preview: p.preview, date: daysAgo(p.age),
        read: false, starred: false, snoozedUntil: null,
        revealedOverride: false, revealedBlockCats: [],
        blocks: [{ category: null, subject: p.subject, preview: p.preview, body: p.preview }]
      });
    });

    out.push({
      id: uid('t'), folder: 'trash', isSubscription: false,
      senderKey: null, senderName: 'Old Newsletter', senderDomain: '', avatar: 'ON',
      subject: 'You will not be missed', preview: 'This is an old, already-deleted email.', date: daysAgo(14),
      read: true, starred: false, snoozedUntil: null,
      revealedOverride: false, revealedBlockCats: [],
      blocks: [{ category: null, subject: 'You will not be missed', preview: '', body: 'This is an old, already-deleted email kept around to demonstrate the Trash folder.' }]
    });

    return out;
  }

  function seedState() {
    var senders = buildSenders();
    var emails = buildSubscriptionEmails(senders).concat(buildGenericEmails());
    return {
      currentFolder: 'inbox',
      currentSubTab: 'senders',
      currentSenderKey: null,
      selectedSenders: {},
      searchQuery: '',
      hiddenSearch: '',
      senders: senders,
      emails: emails
    };
  }

  var state = seedState();
  var history = [];

  function snapshot() {
    return {
      currentFolder: state.currentFolder,
      currentSubTab: state.currentSubTab,
      currentSenderKey: state.currentSenderKey,
      selectedSenders: Object.assign({}, state.selectedSenders),
      senders: JSON.parse(JSON.stringify(state.senders)),
      emails: state.emails.map(function (e) {
        var copy = Object.assign({}, e);
        copy.date = e.date.toISOString();
        copy.blocks = e.blocks.map(function (b) { return Object.assign({}, b); });
        copy.revealedBlockCats = e.revealedBlockCats.slice();
        return copy;
      })
    };
  }

  function restore(snap) {
    state.currentFolder = snap.currentFolder;
    state.currentSubTab = snap.currentSubTab;
    state.currentSenderKey = snap.currentSenderKey;
    state.selectedSenders = snap.selectedSenders;
    state.senders = snap.senders;
    state.emails = snap.emails.map(function (e) {
      var copy = Object.assign({}, e);
      copy.date = new Date(e.date);
      return copy;
    });
  }

  function pushHistory() {
    history.push(snapshot());
    if (history.length > HISTORY_LIMIT) history.shift();
  }

  function undo() {
    if (!history.length) { showToast('Nothing to undo'); return; }
    restore(history.pop());
    closeModal();
    render();
    showToast('Reverted last action');
  }

  /* ----------------------------------------------------------------------
     3. Derived helpers
  ---------------------------------------------------------------------- */

  function sender(key) { return state.senders[key]; }

  function isSenderSnoozed(s) { return !!(s.snoozedUntil && new Date(s.snoozedUntil) > TODAY); }

  function isEmailFullyHidden(e) {
    if (!e.isSubscription || e.revealedOverride) return false;
    var s = sender(e.senderKey);
    if (!s) return false;
    return e.blocks.every(function (b) { return s.toggles[b.category] === false; });
  }

  function isBlockHidden(e, block) {
    if (!e.isSubscription) return false;
    var s = sender(e.senderKey);
    if (!s) return false;
    if (s.toggles[block.category] !== false) return false;
    return e.revealedBlockCats.indexOf(block.category) === -1;
  }

  function isEmailSnoozed(e) {
    return !!(e.snoozedUntil && new Date(e.snoozedUntil) > TODAY);
  }

  function visibleInInbox(e) {
    if (e.folder !== 'inbox') return false;
    if (isEmailFullyHidden(e)) return false;
    if (isEmailSnoozed(e)) return false;
    if (e.isSubscription) {
      var s = sender(e.senderKey);
      if (s && isSenderSnoozed(s)) return false;
    }
    return true;
  }

  function matchesSearch(e, q) {
    if (!q) return true;
    q = q.toLowerCase();
    return (e.subject && e.subject.toLowerCase().indexOf(q) > -1) ||
      (e.senderName && e.senderName.toLowerCase().indexOf(q) > -1) ||
      (e.preview && e.preview.toLowerCase().indexOf(q) > -1);
  }

  function weekBucket(date) {
    var diffDays = Math.floor((TODAY - date) / DAY_MS);
    var w = Math.floor(diffDays / 7);
    return w > 5 ? 5 : w; // 0 = this week ... 5 = 5+ weeks ago
  }

  function senderStats(key) {
    var emails = state.emails.filter(function (e) { return e.isSubscription && e.senderKey === key; });
    var total = emails.length;
    var read = emails.filter(function (e) { return e.read; }).length;
    var weeks = [0, 0, 0, 0, 0, 0];
    emails.forEach(function (e) { weeks[weekBucket(e.date)]++; });
    var avgPerWeek = weeks.reduce(function (a, b) { return a + b; }, 0) / 6;
    var hiddenCount = emails.filter(isEmailFullyHidden).length;
    return {
      total: total, read: read,
      readRate: total ? Math.round((read / total) * 100) : 0,
      weeks: weeks, avgPerWeek: avgPerWeek, hiddenCount: hiddenCount
    };
  }

  function signalScore(s) {
    return s.categories.filter(function (c) { return c.kind === 'signal'; })
      .reduce(function (sum, c) { return sum + c.pct; }, 0);
  }

  function recommendFor(key) {
    var stats = senderStats(key);
    if (stats.readRate < 30 && stats.avgPerWeek >= 1.4) {
      return { type: 'unsub', label: 'Unsubscribe', note: 'Rarely opened, high volume (' + stats.readRate + '% read)' };
    }
    if (stats.readRate < 55) {
      return { type: 'snooze', label: 'Snooze', note: 'Low engagement lately (' + stats.readRate + '% read)' };
    }
    return { type: 'keep', label: 'Keep', note: 'You engage with this regularly (' + stats.readRate + '% read)' };
  }

  /* ----------------------------------------------------------------------
     4. Rendering — shell (sidebar counts, active states)
  ---------------------------------------------------------------------- */

  function updateSidebarActive() {
    document.querySelectorAll('.folder-item').forEach(function (li) {
      li.classList.toggle('active', li.dataset.folder === state.currentFolder);
    });
  }

  function updateCounts() {
    var inboxUnread = state.emails.filter(function (e) { return visibleInInbox(e) && !e.read; }).length;
    var subsCount = Object.keys(state.senders).filter(function (k) { return !state.senders[k].unsubscribed; }).length;
    var ci = document.getElementById('count-inbox');
    var cs = document.getElementById('count-subs');
    if (ci) ci.textContent = inboxUnread || '';
    if (cs) cs.textContent = subsCount || '';
  }

  function render() {
    updateSidebarActive();
    updateCounts();
    var root = document.getElementById('content');
    root.innerHTML = '';
    if (state.currentFolder === 'subscriptions') {
      root.appendChild(renderSubscriptions());
    } else {
      root.appendChild(renderMailFolder(state.currentFolder));
    }
  }

  /* ----------------------------------------------------------------------
     5. Generic mail folder (inbox, starred, sent, drafts, spam, trash)
  ---------------------------------------------------------------------- */

  var FOLDER_META = {
    inbox: { title: 'Inbox', sub: 'Subscription emails you have muted are tucked away automatically.' },
    starred: { title: 'Starred', sub: 'Messages you flagged for later.' },
    sent: { title: 'Sent', sub: 'Messages you have sent.' },
    drafts: { title: 'Drafts', sub: 'Unfinished messages.' },
    spam: { title: 'Spam', sub: 'Marked as spam.' },
    trash: { title: 'Trash', sub: 'Deleted messages. Nothing here is gone for real in this demo.' }
  };

  function emailsForFolder(folder) {
    if (folder === 'inbox') {
      return state.emails.filter(visibleInInbox);
    }
    if (folder === 'starred') {
      return state.emails.filter(function (e) { return e.starred && e.folder !== 'trash'; });
    }
    return state.emails.filter(function (e) { return e.folder === folder; });
  }

  function renderMailFolder(folder) {
    var meta = FOLDER_META[folder];
    var wrap = h('<div></div>');
    wrap.appendChild(h(
      '<div class="pane-header">' +
        '<div><h2 class="pane-title">' + esc(meta.title) + '</h2><div class="pane-sub">' + esc(meta.sub) + '</div></div>' +
      '</div>'
    ));

    var list = state.emails.filter(function (e) {
      if (folder === 'inbox') return visibleInInbox(e);
      if (folder === 'starred') return e.starred && e.folder !== 'trash';
      return e.folder === folder;
    }).filter(function (e) { return matchesSearch(e, state.searchQuery); })
      .sort(function (a, b) { return b.date - a.date; });

    if (!list.length) {
      wrap.appendChild(h(
        '<div class="empty-state"><h3>Nothing here</h3><p>' +
        (state.searchQuery ? 'No messages match "' + esc(state.searchQuery) + '".' : 'This folder is empty right now.') +
        '</p></div>'
      ));
      return wrap;
    }

    var ul = h('<div class="mail-list"></div>');
    list.forEach(function (e) { ul.appendChild(renderMailRow(e, folder)); });
    wrap.appendChild(ul);
    return wrap;
  }

  function renderMailRow(e, folder) {
    var s = e.isSubscription ? sender(e.senderKey) : null;
    var badges = '';
    if (e.isSubscription) {
      var primaryCat = e.blocks[0].category;
      badges += '<span class="badge badge-tag">' + esc(primaryCat) + '</span>';
      if (e.blocks.length > 1) badges += '<span class="badge badge-partial">+' + (e.blocks.length - 1) + ' more</span>';
      if (s && s.unsubscribed) badges += '<span class="badge badge-unsub">Unsubscribed</span>';
      if (s && isSenderSnoozed(s)) badges += '<span class="badge badge-snooze">Snoozed</span>';
    }
    if (isEmailSnoozed(e)) badges += '<span class="badge badge-snooze">Snoozed</span>';

    var row = h(
      '<div class="mail-row' + (e.read ? '' : ' unread') + '" data-action="open-email" data-id="' + e.id + '">' +
        '<div class="mail-avatar">' + esc(e.avatar || '?') + '</div>' +
        '<div class="mail-main">' +
          '<div class="mail-topline">' +
            '<span class="mail-from">' + esc(e.senderName) + '</span>' +
            '<span class="mail-date">' + esc(fmtDate(e.date)) + '</span>' +
          '</div>' +
          '<div class="mail-subject">' + esc(e.subject) + '</div>' +
          '<div class="mail-preview">' + esc(e.preview) + '</div>' +
        '</div>' +
        '<div class="mail-badges">' + badges + '</div>' +
      '</div>'
    );
    return row;
  }

  /* ----------------------------------------------------------------------
     6. Subscriptions tab
  ---------------------------------------------------------------------- */

  function renderSubscriptions() {
    var wrap = h('<div></div>');
    var totalHidden = state.emails.filter(isEmailFullyHidden).length;
    wrap.appendChild(h(
      '<div class="subs-header">' +
        '<h2 class="pane-title">Subscriptions</h2>' +
        '<div class="pane-sub">' + Object.keys(state.senders).length + ' senders tracked · ' + totalHidden + ' emails currently hidden by your filters</div>' +
      '</div>'
    ));

    var tabs = h(
      '<div class="subs-tabs">' +
        tabHtml('senders', 'Senders') +
        tabHtml('hidden', 'Hidden (' + totalHidden + ')') +
        tabHtml('digest', 'Digest') +
      '</div>'
    );
    wrap.appendChild(tabs);

    var body = h('<div class="subs-body"></div>');
    if (state.currentSubTab === 'senders') {
      if (state.currentSenderKey) body.appendChild(renderSenderDetail(state.currentSenderKey));
      else body.appendChild(renderSenderCards());
    } else if (state.currentSubTab === 'hidden') {
      body.appendChild(renderHiddenTab());
    } else if (state.currentSubTab === 'digest') {
      body.appendChild(renderDigestTab());
    }
    wrap.appendChild(body);
    return wrap;
  }

  function tabHtml(key, label) {
    var active = state.currentSubTab === key ? ' active' : '';
    return '<div class="subs-tab' + active + '" data-action="switch-subtab" data-subtab="' + key + '">' + esc(label) + '</div>';
  }

  function renderSenderCards() {
    var wrap = h('<div></div>');
    var selectedKeys = Object.keys(state.selectedSenders).filter(function (k) { return state.selectedSenders[k]; });

    if (selectedKeys.length) {
      wrap.appendChild(h(
        '<div class="bulk-bar">' +
          '<span><strong>' + selectedKeys.length + '</strong> sender' + (selectedKeys.length > 1 ? 's' : '') + ' selected</span>' +
          '<span class="spacer"></span>' +
          '<button class="btn btn-sm" data-action="bulk-snooze">Snooze 1 week</button>' +
          '<button class="btn btn-sm btn-danger" data-action="bulk-unsubscribe">Unsubscribe all</button>' +
          '<button class="btn btn-sm btn-danger" data-action="bulk-delete">Delete all their mail</button>' +
          '<button class="btn btn-sm btn-ghost" data-action="bulk-clear">Clear</button>' +
        '</div>'
      ));
    }

    var grid = h('<div class="card-grid"></div>');
    Object.keys(state.senders).forEach(function (key) {
      grid.appendChild(renderSenderCard(state.senders[key]));
    });
    wrap.appendChild(grid);
    return wrap;
  }

  function renderSenderCard(s) {
    var stats = senderStats(s.key);
    var score = signalScore(s);
    var segs = s.categories.map(function (c) {
      return '<span class="signal-seg" style="width:' + c.pct + '%;background:var(--' + c.color + ')" title="' + esc(c.name) + ' ' + c.pct + '%"></span>';
    }).join('');
    var legend = s.categories.map(function (c) {
      return '<span><span class="legend-dot" style="background:var(--' + c.color + ')"></span>' + esc(c.name) + ' ' + c.pct + '%</span>';
    }).join('');
    var flags = '';
    if (s.unsubscribed) flags += '<span class="badge badge-unsub">Unsubscribed</span>';
    if (isSenderSnoozed(s)) flags += '<span class="badge badge-snooze">Snoozed till ' + fmtDate(new Date(s.snoozedUntil)) + '</span>';
    if (stats.hiddenCount) flags += '<span class="badge badge-muted">' + stats.hiddenCount + ' hidden</span>';

    var checked = state.selectedSenders[s.key] ? ' checked' : '';
    var card = h(
      '<div class="sender-card' + (s.unsubscribed ? ' is-unsub' : '') + '" data-key="' + s.key + '">' +
        '<div class="card-top">' +
          '<input type="checkbox" class="card-select" data-action="toggle-select-sender" data-key="' + s.key + '"' + checked + '>' +
          '<div class="card-clickable" data-action="open-sender" data-key="' + s.key + '">' +
            '<div class="card-sender-name">' + esc(s.name) + '</div>' +
            '<div class="card-sender-domain">' + esc(s.domain) + '</div>' +
            '<div class="card-flags">' + flags + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card-clickable" data-action="open-sender" data-key="' + s.key + '">' +
          '<div class="signal-meter">' + segs + '</div>' +
          '<div class="card-meta-row"><span>' + stats.total + ' emails · ' + stats.readRate + '% read</span><span class="signal-score">' + score + '% signal</span></div>' +
          '<div class="card-legend">' + legend + '</div>' +
        '</div>' +
        '<div class="card-actions">' +
          '<button class="btn btn-sm" data-action="open-sender" data-key="' + s.key + '">View content</button>' +
          '<select class="card-snooze-select" data-action="sender-snooze-select" data-key="' + s.key + '">' +
            '<option value="">Snooze…</option>' +
            '<option value="1">1 day</option>' +
            '<option value="7">1 week</option>' +
            '<option value="30">1 month</option>' +
            (isSenderSnoozed(s) ? '<option value="0">Cancel snooze</option>' : '') +
          '</select>' +
          (s.unsubscribed
            ? '<button class="btn btn-sm btn-gold" data-action="resubscribe-sender" data-key="' + s.key + '">Resubscribe</button>'
            : '<button class="btn btn-sm btn-danger" data-action="unsubscribe-sender" data-key="' + s.key + '">Unsubscribe</button>') +
        '</div>' +
      '</div>'
    );
    return card;
  }

  function renderSenderDetail(key) {
    var s = sender(key);
    if (!s) { state.currentSenderKey = null; return renderSenderCards(); }
    var stats = senderStats(key);
    var wrap = h('<div></div>');
    wrap.appendChild(h('<button class="btn btn-sm btn-ghost detail-back" data-action="back-to-senders">← All senders</button>'));

    var head = h(
      '<div class="detail-head">' +
        '<div class="detail-head-top">' +
          '<div><div class="detail-sender-name">' + esc(s.name) + '</div><div class="detail-sender-domain">' + esc(s.domain) + ' · ' + stats.total + ' emails · ' + stats.readRate + '% read · ' + stats.avgPerWeek.toFixed(1) + '/week</div></div>' +
          '<div class="detail-actions">' +
            '<select class="card-snooze-select" data-action="sender-snooze-select" data-key="' + s.key + '">' +
              '<option value="">Snooze…</option>' +
              '<option value="1">1 day</option>' +
              '<option value="7">1 week</option>' +
              '<option value="30">1 month</option>' +
              (isSenderSnoozed(s) ? '<option value="0">Cancel snooze</option>' : '') +
            '</select>' +
            (s.unsubscribed
              ? '<button class="btn btn-gold" data-action="resubscribe-sender" data-key="' + s.key + '">Resubscribe</button>'
              : '<button class="btn btn-danger" data-action="unsubscribe-sender" data-key="' + s.key + '">Unsubscribe</button>') +
          '</div>' +
        '</div>' +
        (s.unsubscribed ? '<div class="banner banner-danger">You have unsubscribed from ' + esc(s.name) + '. Past emails stay in your inbox, but no new content will be routed here.</div>' : '') +
        (isSenderSnoozed(s) ? '<div class="banner banner-sage">Snoozed until ' + fmtDateLong(new Date(s.snoozedUntil)) + ' — their emails are tucked out of your inbox until then.</div>' : '') +
      '</div>'
    );
    wrap.appendChild(head);

    var toggleGrid = h('<div class="toggle-grid"></div>');
    s.categories.forEach(function (c) {
      var on = s.toggles[c.name] !== false;
      toggleGrid.appendChild(h(
        '<div class="toggle-row">' +
          '<div class="toggle-row-top">' +
            '<div><div class="toggle-tag-name">' + esc(c.name) + '</div><div class="toggle-pct">' + c.pct + '% of content · ' + (c.kind === 'signal' ? 'usually wanted' : 'usually noise') + '</div></div>' +
            '<label class="switch"><input type="checkbox" data-action="toggle-category" data-key="' + s.key + '" data-cat="' + esc(c.name) + '"' + (on ? ' checked' : '') + '><span class="slider"></span></label>' +
          '</div>' +
          '<div class="toggle-row-foot"><button class="btn btn-sm btn-ghost btn-danger-text" data-action="delete-category" data-key="' + s.key + '" data-cat="' + esc(c.name) + '">Delete all "' + esc(c.name) + '" mail</button></div>' +
        '</div>'
      ));
    });
    wrap.appendChild(toggleGrid);

    var visibleEmails = state.emails.filter(function (e) {
      return e.isSubscription && e.senderKey === key && e.folder === 'inbox' && !isEmailFullyHidden(e);
    }).sort(function (a, b) { return b.date - a.date; });

    wrap.appendChild(h('<div class="detail-list-head"><h3>Inbox from ' + esc(s.name) + ' (' + visibleEmails.length + ')</h3></div>'));

    if (!visibleEmails.length) {
      wrap.appendChild(h('<div class="empty-state"><h3>All caught up</h3><p>Nothing visible from this sender right now — check the Hidden tab if you muted everything.</p></div>'));
    } else {
      var list = h('<div class="mail-list"></div>');
      visibleEmails.forEach(function (e) { list.appendChild(renderSubEmailRow(e)); });
      wrap.appendChild(list);
    }
    return wrap;
  }

  function renderSubEmailRow(e) {
    var badges = '<span class="badge badge-tag">' + esc(e.blocks[0].category) + '</span>';
    if (e.blocks.length > 1) badges += '<span class="badge badge-partial">+' + (e.blocks.length - 1) + ' more</span>';
    if (isEmailSnoozed(e)) badges += '<span class="badge badge-snooze">Snoozed</span>';

    var row = h(
      '<div class="mail-row' + (e.read ? '' : ' unread') + '">' +
        '<div class="mail-avatar" data-action="open-email" data-id="' + e.id + '" style="cursor:pointer">' + esc(e.avatar) + '</div>' +
        '<div class="mail-main" data-action="open-email" data-id="' + e.id + '" style="cursor:pointer">' +
          '<div class="mail-topline"><span class="mail-from">' + esc(e.subject) + '</span><span class="mail-date">' + esc(fmtDate(e.date)) + '</span></div>' +
          '<div class="mail-preview">' + esc(e.preview) + '</div>' +
        '</div>' +
        '<div class="mail-row-actions">' +
          '<div class="mail-badges">' + badges + '</div>' +
          '<select class="mini-select" data-action="email-snooze-select" data-id="' + e.id + '">' +
            '<option value="">Snooze</option>' +
            '<option value="1">1 day</option>' +
            '<option value="7">1 week</option>' +
            (isEmailSnoozed(e) ? '<option value="0">Cancel</option>' : '') +
          '</select>' +
        '</div>' +
      '</div>'
    );
    return row;
  }

  function renderHiddenTab() {
    var wrap = h('<div></div>');
    wrap.appendChild(h(
      '<div class="hidden-toolbar">' +
        '<input type="text" class="search-input" id="hiddenSearch" placeholder="Search hidden emails by sender or subject…" value="' + esc(state.hiddenSearch) + '">' +
      '</div>'
    ));

    var hidden = state.emails.filter(function (e) { return isFullyHiddenRaw(e); })
      .filter(function (e) { return matchesSearch(e, state.hiddenSearch); })
      .sort(function (a, b) { return b.date - a.date; });

    if (!hidden.length) {
      wrap.appendChild(h('<div class="empty-state"><h3>Nothing hidden' + (state.hiddenSearch ? ' matches that search' : '') + '</h3><p>Emails you mute end up here so you can find and reveal them later.</p></div>'));
      return wrap;
    }

    var list = h('<div class="mail-list"></div>');
    hidden.forEach(function (e) {
      var s = sender(e.senderKey);
      var row = h(
        '<div class="mail-row">' +
          '<div class="mail-avatar">' + esc(e.avatar) + '</div>' +
          '<div class="mail-main">' +
            '<div class="mail-topline"><span class="mail-from">' + esc(e.senderName) + '</span><span class="mail-date">' + esc(fmtDate(e.date)) + '</span></div>' +
            '<div class="mail-subject">' + esc(e.subject) + '</div>' +
            '<div class="mail-preview">' + esc(e.preview) + '</div>' +
          '</div>' +
          '<div class="mail-badges"><span class="badge badge-tag">' + esc(e.blocks[0].category) + '</span><span class="badge badge-muted">Hidden</span></div>' +
          '<div class="mail-row-actions"><button class="btn btn-sm btn-gold" data-action="reveal-email" data-id="' + e.id + '">Reveal</button></div>' +
        '</div>'
      );
      list.appendChild(row);
    });
    wrap.appendChild(list);
    return wrap;
  }

  function isFullyHiddenRaw(e) {
    if (!e.isSubscription || e.folder !== 'inbox') return false;
    var s = sender(e.senderKey);
    if (!s) return false;
    var actuallyOff = e.blocks.every(function (b) { return s.toggles[b.category] === false; });
    return actuallyOff; // ignore revealedOverride so revealed items still browsable/searchable here
  }

  function renderDigestTab() {
    var wrap = h('<div class="digest-grid"></div>');
    var left = h('<div></div>');
    var right = h('<div></div>');

    // ---- content mix (aggregate) ----
    var mixMap = {};
    Object.keys(state.senders).forEach(function (key) {
      var s = state.senders[key];
      s.categories.forEach(function (c) {
        var label = s.name + ' — ' + c.name;
        mixMap[label] = { pct: c.pct, color: c.color };
      });
    });
    var mixRows = Object.keys(mixMap).map(function (k) { return { label: k, pct: mixMap[k].pct, color: mixMap[k].color }; })
      .sort(function (a, b) { return b.pct - a.pct; }).slice(0, 8);
    var mixHtml = mixRows.map(function (r) {
      return '<div class="mix-row"><span class="mix-label">' + esc(r.label) + '</span><div class="mix-bar"><span style="width:' + r.pct + '%;background:var(--' + r.color + ')"></span></div><span class="mix-score">' + r.pct + '%</span></div>';
    }).join('');
    left.appendChild(h('<div class="digest-card"><h3>Content mix across your subscriptions</h3>' + mixHtml + '</div>'));

    // ---- weekly volume ----
    var weeks = [0, 0, 0, 0, 0, 0];
    state.emails.filter(function (e) { return e.isSubscription; }).forEach(function (e) { weeks[weekBucket(e.date)]++; });
    var maxW = Math.max.apply(null, weeks.concat([1]));
    var labels = ['This wk', '1 wk ago', '2 wk ago', '3 wk ago', '4 wk ago', '5+ wk ago'];
    var freqHtml = '<div class="freq-chart">' + weeks.map(function (v, i) {
      var hpx = Math.max(3, Math.round((v / maxW) * 90));
      return '<div class="freq-bar-wrap"><div class="freq-bar" style="height:' + hpx + 'px" title="' + v + ' emails"></div><div class="freq-label">' + labels[5 - i] + '</div></div>';
    }).reverse().join('') + '</div>';
    left.appendChild(h('<div class="digest-card"><h3>Weekly volume, all subscriptions</h3>' + freqHtml + '</div>'));

    // ---- read rate by sender ----
    var readHtml = Object.keys(state.senders).map(function (key) {
      var s = state.senders[key];
      var stats = senderStats(key);
      return '<div class="read-row"><span class="read-label">' + esc(s.name) + '</span><div class="read-bar"><div class="read-fill" style="width:' + stats.readRate + '%"></div></div><span class="read-score">' + stats.readRate + '%</span></div>';
    }).join('');
    right.appendChild(h('<div class="digest-card"><h3>Read rate by sender</h3>' + readHtml + '</div>'));

    // ---- recommendations ----
    var recHtml = Object.keys(state.senders).map(function (key) {
      var s = state.senders[key];
      var rec = recommendFor(key);
      var cls = rec.type === 'unsub' ? 'rec-unsub' : rec.type === 'snooze' ? 'rec-snooze' : 'rec-keep';
      var actionBtn = rec.type === 'keep'
        ? ''
        : '<button class="btn btn-sm" data-action="rec-action" data-key="' + s.key + '" data-rec="' + rec.type + '">Apply</button>';
      return '<div class="rec-card"><div class="rec-left"><strong>' + esc(s.name) + '</strong><div class="rec-note">' + esc(rec.note) + '</div></div>' +
        '<span class="rec-badge ' + cls + '">' + esc(rec.label) + '</span>' + actionBtn + '</div>';
    }).join('');
    right.appendChild(h('<div class="digest-card"><h3>Recommendations</h3>' + recHtml + '</div>'));

    wrap.appendChild(left);
    wrap.appendChild(right);
    return wrap;
  }

  /* ----------------------------------------------------------------------
     7. Email modal
  ---------------------------------------------------------------------- */

  function openEmailModal(id) {
    var e = state.emails.find(function (x) { return x.id === id; });
    if (!e) return;
    if (!e.read) {
      pushHistory();
      e.read = true;
      render();
    }
    var root = document.getElementById('modal-root');
    root.innerHTML = '';

    var blocksHtml = e.blocks.map(function (b) {
      if (isBlockHidden(e, b)) {
        return '<div class="content-block block-muted-wrap">' +
          '<div class="block-tag">' + esc(b.category) + ' · muted</div>' +
          '<div class="block-muted">' + esc(b.body) + '</div>' +
          '<div class="reveal-overlay">' +
            '<span>This content is muted for "' + esc(b.category) + '"</span>' +
            '<button class="btn btn-sm btn-gold" data-action="reveal-block" data-id="' + e.id + '" data-cat="' + esc(b.category) + '">Reveal this section</button>' +
          '</div>' +
        '</div>';
      }
      return '<div class="content-block">' +
        (b.category ? '<div class="block-tag">' + esc(b.category) + '</div>' : '') +
        '<div style="white-space:pre-line">' + esc(b.body) + '</div>' +
      '</div>';
    }).join('');

    var hiddenBanner = e.isSubscription && e.revealedOverride && isFullyHiddenRaw(e)
      ? '<div class="hidden-banner"><span>You revealed this email even though its category is muted. It will keep showing until you re-mute it.</span></div>'
      : '';

    var s = e.isSubscription ? sender(e.senderKey) : null;
    var modal = h(
      '<div class="modal-overlay" data-action="close-modal">' +
        '<div class="modal" id="modalCard">' +
          '<div class="modal-head">' +
            '<div><div class="modal-subject">' + esc(e.subject) + '</div><div class="modal-from">' + esc(e.senderName) + (e.senderDomain ? ' · ' + esc(e.senderDomain) : '') + ' · ' + esc(fmtDateLong(e.date)) + '</div></div>' +
            '<button class="modal-close" data-action="close-modal">×</button>' +
          '</div>' +
          '<div class="modal-body">' + hiddenBanner + blocksHtml + '</div>' +
          '<div class="modal-actions">' +
            '<button class="btn btn-sm" data-action="toggle-star" data-id="' + e.id + '">' + (e.starred ? '★ Starred' : '☆ Star') + '</button>' +
            (e.folder !== 'trash' ? '<button class="btn btn-sm btn-danger-text" data-action="delete-email" data-id="' + e.id + '">Delete</button>' : '') +
            (s ? '<button class="btn btn-sm" data-action="open-sender-from-modal" data-key="' + s.key + '">View sender</button>' : '') +
            (s && !s.unsubscribed ? '<button class="btn btn-sm btn-danger" data-action="unsubscribe-sender" data-key="' + s.key + '">Unsubscribe</button>' : '') +
            '<button class="btn btn-sm btn-ghost" data-action="close-modal">Close</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    // stop clicks inside the card from closing via overlay
    modal.querySelector('#modalCard').addEventListener('click', function (ev) { ev.stopPropagation(); });
    root.appendChild(modal);
  }

  function closeModal() {
    var root = document.getElementById('modal-root');
    root.innerHTML = '';
  }

  /* ----------------------------------------------------------------------
     8. Action handlers
  ---------------------------------------------------------------------- */

  function confirmAction(msg) { return window.confirm(msg); }

  function handleClick(ev) {
    var target = ev.target.closest('[data-action]');
    if (!target) return;
    var action = target.dataset.action;

    switch (action) {
      case 'switch-folder':
        state.currentFolder = target.dataset.folder;
        state.searchQuery = '';
        var gs = document.getElementById('globalSearch'); if (gs) gs.value = '';
        closeModal();
        render();
        break;

      case 'undo':
        undo();
        break;

      case 'reset':
        if (confirmAction('Start over? This clears every change you made in this demo session.')) {
          uidCounter = 1;
          state = seedState();
          history = [];
          closeModal();
          render();
          showToast('Reset to the starting demo data');
        }
        break;

      case 'compose':
        showToast('Composing is not wired up in this prototype — it focuses on subscription management.');
        break;

      case 'open-email':
        openEmailModal(target.dataset.id);
        break;

      case 'close-modal':
        closeModal();
        break;

      case 'toggle-star': {
        var em = state.emails.find(function (x) { return x.id === target.dataset.id; });
        if (em) { pushHistory(); em.starred = !em.starred; render(); openEmailModal(em.id); showToast(em.starred ? 'Starred' : 'Unstarred'); }
        break;
      }

      case 'delete-email': {
        var em2 = state.emails.find(function (x) { return x.id === target.dataset.id; });
        if (em2) { pushHistory(); em2.folder = 'trash'; closeModal(); render(); showToast('Moved to Trash'); }
        break;
      }

      case 'reveal-block': {
        var em3 = state.emails.find(function (x) { return x.id === target.dataset.id; });
        if (em3) {
          pushHistory();
          em3.revealedBlockCats.push(target.dataset.cat);
          openEmailModal(em3.id);
        }
        break;
      }

      case 'reveal-email': {
        var em4 = state.emails.find(function (x) { return x.id === target.dataset.id; });
        if (em4) { pushHistory(); em4.revealedOverride = true; render(); showToast('Email revealed — find it back in the sender\'s inbox list'); }
        break;
      }

      case 'switch-subtab':
        state.currentSubTab = target.dataset.subtab;
        state.currentSenderKey = null;
        render();
        break;

      case 'toggle-select-sender': {
        var key = target.dataset.key;
        state.selectedSenders[key] = target.checked;
        render();
        break;
      }

      case 'open-sender':
      case 'open-sender-from-modal':
        state.currentFolder = 'subscriptions';
        state.currentSubTab = 'senders';
        state.currentSenderKey = target.dataset.key;
        closeModal();
        render();
        break;

      case 'back-to-senders':
        state.currentSenderKey = null;
        render();
        break;

      case 'unsubscribe-sender': {
        var sk = target.dataset.key;
        pushHistory();
        state.senders[sk].unsubscribed = true;
        render();
        showToast('Unsubscribed from ' + state.senders[sk].name);
        break;
      }

      case 'resubscribe-sender': {
        var sk2 = target.dataset.key;
        pushHistory();
        state.senders[sk2].unsubscribed = false;
        render();
        showToast('Resubscribed to ' + state.senders[sk2].name);
        break;
      }

      case 'delete-category': {
        var dk = target.dataset.key, dc = target.dataset.cat;
        if (confirmAction('Delete all "' + dc + '" emails from ' + state.senders[dk].name + '? Use "Undo last action" if you change your mind.')) {
          pushHistory();
          state.emails.forEach(function (e) {
            if (e.isSubscription && e.senderKey === dk && e.folder === 'inbox') {
              var hasCat = e.blocks.some(function (b) { return b.category === dc; });
              if (hasCat) {
                if (e.blocks.length === 1) { e.folder = 'trash'; }
                else { e.blocks = e.blocks.filter(function (b) { return b.category !== dc; }); }
              }
            }
          });
          render();
          showToast('Deleted "' + dc + '" emails from ' + state.senders[dk].name);
        }
        break;
      }

      case 'bulk-unsubscribe': {
        var keys = Object.keys(state.selectedSenders).filter(function (k) { return state.selectedSenders[k]; });
        if (!keys.length) break;
        pushHistory();
        keys.forEach(function (k) { state.senders[k].unsubscribed = true; });
        state.selectedSenders = {};
        render();
        showToast('Unsubscribed from ' + keys.length + ' sender' + (keys.length > 1 ? 's' : ''));
        break;
      }

      case 'bulk-snooze': {
        var keys2 = Object.keys(state.selectedSenders).filter(function (k) { return state.selectedSenders[k]; });
        if (!keys2.length) break;
        pushHistory();
        var until = new Date(TODAY.getTime() + 7 * DAY_MS);
        keys2.forEach(function (k) { state.senders[k].snoozedUntil = until.toISOString(); });
        state.selectedSenders = {};
        render();
        showToast('Snoozed ' + keys2.length + ' sender' + (keys2.length > 1 ? 's' : '') + ' for 1 week');
        break;
      }

      case 'bulk-delete': {
        var keys3 = Object.keys(state.selectedSenders).filter(function (k) { return state.selectedSenders[k]; });
        if (!keys3.length) break;
        if (confirmAction('Delete all inbox mail from ' + keys3.length + ' selected sender(s)? Use "Undo last action" if you change your mind.')) {
          pushHistory();
          state.emails.forEach(function (e) {
            if (e.isSubscription && keys3.indexOf(e.senderKey) > -1 && e.folder === 'inbox') e.folder = 'trash';
          });
          state.selectedSenders = {};
          render();
          showToast('Deleted mail from ' + keys3.length + ' sender' + (keys3.length > 1 ? 's' : ''));
        }
        break;
      }

      case 'bulk-clear':
        state.selectedSenders = {};
        render();
        break;

      case 'rec-action': {
        var rk = target.dataset.key, rt = target.dataset.rec;
        pushHistory();
        if (rt === 'unsub') { state.senders[rk].unsubscribed = true; showToast('Unsubscribed from ' + state.senders[rk].name); }
        else if (rt === 'snooze') { state.senders[rk].snoozedUntil = new Date(TODAY.getTime() + 7 * DAY_MS).toISOString(); showToast('Snoozed ' + state.senders[rk].name + ' for 1 week'); }
        render();
        break;
      }
    }
  }

  function handleChange(ev) {
    var target = ev.target.closest('[data-action]');
    if (!target) return;
    var action = target.dataset.action;

    if (action === 'toggle-category') {
      var key = target.dataset.key, cat = target.dataset.cat;
      pushHistory();
      state.senders[key].toggles[cat] = target.checked;
      render();
      showToast((target.checked ? 'Showing' : 'Muting') + ' "' + cat + '" from ' + state.senders[key].name);
    }

    if (action === 'sender-snooze-select') {
      var val = target.value;
      if (val === '') return;
      var sk = target.dataset.key;
      pushHistory();
      if (val === '0') { state.senders[sk].snoozedUntil = null; showToast('Snooze cancelled for ' + state.senders[sk].name); }
      else {
        var until = new Date(TODAY.getTime() + parseInt(val, 10) * DAY_MS);
        state.senders[sk].snoozedUntil = until.toISOString();
        showToast(state.senders[sk].name + ' snoozed until ' + fmtDate(until));
      }
      render();
    }

    if (action === 'email-snooze-select') {
      var val2 = target.value;
      if (val2 === '') return;
      var em = state.emails.find(function (x) { return x.id === target.dataset.id; });
      if (!em) return;
      pushHistory();
      if (val2 === '0') { em.snoozedUntil = null; showToast('Snooze cancelled'); }
      else {
        var until2 = new Date(TODAY.getTime() + parseInt(val2, 10) * DAY_MS);
        em.snoozedUntil = until2.toISOString();
        showToast('Snoozed until ' + fmtDate(until2));
      }
      render();
    }
  }

  function handleInput(ev) {
    if (ev.target.id === 'globalSearch') {
      state.searchQuery = ev.target.value;
      if (state.currentFolder !== 'subscriptions') render();
    }
    if (ev.target.id === 'hiddenSearch') {
      state.hiddenSearch = ev.target.value;
      render();
      var input = document.getElementById('hiddenSearch');
      if (input) { input.focus(); var v = input.value; input.value = ''; input.value = v; }
    }
  }

  /* ----------------------------------------------------------------------
     9. Init
  ---------------------------------------------------------------------- */

  document.addEventListener('click', handleClick);
  document.addEventListener('change', handleChange);
  document.addEventListener('input', handleInput);

  render();
})();
