/* conversation-roleplay.js : 会話れんしゅう(韓国語アプリ)
 *  相手が韓国語で話しかけ → あなたが答える → 答えの見本を聞く、の練習です。
 *  教材(window.LESSONS)の「会話A・会話B」をそのまま使います。教材は変更しません。
 *  ・声の聞き取りが使える端末では、答えがお手本に近いかを判定します(使えない端末では、自分で確かめます)
 *  ・「ヒント」でカタカナと日本語を見られます
 *  ・2026-12-26: 6つの場面(食堂・買い物・ホテル・タクシー・道・初対面)を追加。5回のやりとりが続く。
 *    最後の「Geminiと自由に話す」は、文をコピーしてGeminiを開くだけ(料金はかからない)
 *  外したいときは、readable-kana.js の「会話れんしゅう」の4行を消すだけ。
 */
(function () {
  'use strict';
  var synth = window.speechSynthesis;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var LABEL = { beginner: '初級', intermediate: '中級', daily: '日常', travel: '旅行', business: '仕事', advanced: '上級', super: '超級' };
  var STAT = 'korRoleStats';

  /* 場面: [相手の韓国語, カタカナ, 日本語, あなたの韓国語, カタカナ, 日本語] を5回ずつ */
  var SCENES = [
    { icon: '🍚', title: '食堂で注文', who: 'お店の人', turns: [
      ['어서 오세요. 몇 분이세요?', 'オソ オセヨ。ミョッ プニセヨ?', 'いらっしゃいませ。何名さまですか?', '두 명이에요.', 'トゥ ミョンイエヨ', '2人です。'],
      ['주문하시겠어요?', 'チュムナシゲッソヨ?', 'ご注文なさいますか?', '비빔밥 두 개 주세요.', 'ピビンパプ トゥ ゲ ジュセヨ', 'ビビンバを2つください。'],
      ['매운 거 괜찮으세요?', 'メウン ゴ ケンチャヌセヨ?', '辛いものは大丈夫ですか?', '안 맵게 해 주세요.', 'アン メプッケ ヘ ジュセヨ', '辛くしないでください。'],
      ['맛있게 드세요.', 'マシッケ トゥセヨ', 'どうぞ召し上がってください。', '잘 먹겠습니다.', 'チャル モッケッスムニダ', 'いただきます。'],
      ['더 필요한 거 있으세요?', 'ト ピリョハン ゴ イッスセヨ?', 'ほかに必要なものはありますか?', '물 좀 주세요.', 'ムル ジョム ジュセヨ', 'お水をください。']] },
    { icon: '🛍️', title: '市場で買い物', who: 'お店の人', turns: [
      ['뭐 찾으세요?', 'ムォ チャジュセヨ?', '何をお探しですか?', '김 있어요?', 'キム イッソヨ?', 'のりはありますか?'],
      ['네, 이쪽에 있어요.', 'ネ、イッチョゲ イッソヨ', 'はい、こちらにあります。', '이거 얼마예요?', 'イゴ オルマエヨ?', 'これはいくらですか?'],
      ['만 원이에요.', 'マ ヌォニエヨ', '1万ウォンです。', '좀 깎아 주세요.', 'チョム カッカ ジュセヨ', '少しまけてください。'],
      ['그럼 구천 원에 드릴게요.', 'クロム クチョ ヌォネ トゥリルケヨ', 'では、9千ウォンにします。', '좋아요. 두 개 주세요.', 'チョアヨ。トゥ ゲ ジュセヨ', 'いいですね。2つください。'],
      ['봉투 필요하세요?', 'ポントゥ ピリョハセヨ?', '袋は要りますか?', '네, 봉투 주세요.', 'ネ、ポントゥ ジュセヨ', 'はい、袋をください。']] },
    { icon: '🏨', title: 'ホテルの受付', who: '受付の人', turns: [
      ['안녕하세요. 예약하셨어요?', 'アンニョンハセヨ。イェヤカショッソヨ?', 'こんにちは。ご予約はされましたか?', '네, 예약했어요.', 'ネ、イェヤケッソヨ', 'はい、予約しました。'],
      ['여권 좀 보여 주세요.', 'ヨックォン ジョム ポヨ ジュセヨ', 'パスポートを見せてください。', '네, 여기 있어요.', 'ネ、ヨギ イッソヨ', 'はい、ここにあります。'],
      ['방은 오 층이에요.', 'パンウン オ チュンイエヨ', 'お部屋は5階です。', '아침은 몇 시예요?', 'アチムン ミョッ シエヨ?', '朝食は何時ですか?'],
      ['일곱 시부터 열 시까지예요.', 'イルゴプ シブト ヨル シッカジエヨ', '7時から10時までです。', '체크아웃은 몇 시예요?', 'チェクアウスン ミョッ シエヨ?', 'チェックアウトは何時ですか?'],
      ['열한 시예요. 편히 쉬세요.', 'ヨラン シエヨ。ピョニ シィセヨ', '11時です。ごゆっくりどうぞ。', '감사합니다.', 'カムサハムニダ', 'ありがとうございます。']] },
    { icon: '🚕', title: 'タクシーに乗る', who: '運転手さん', turns: [
      ['어디로 가세요?', 'オディロ カセヨ?', 'どちらまで行かれますか?', '명동으로 가 주세요.', 'ミョンドンウロ カ ジュセヨ', '明洞(ミョンドン)へ行ってください。'],
      ['명동 어디쯤이에요?', 'ミョンドン オディッチュミエヨ?', '明洞のどのあたりですか?', '명동역 앞이에요.', 'ミョンドンニョク アピエヨ', '明洞駅の前です。'],
      ['길이 좀 막혀요.', 'キリ ジョム マキョヨ', '道が少し混んでいます。', '얼마나 걸려요?', 'オルマナ コルリョヨ?', 'どのくらいかかりますか?'],
      ['이십 분쯤 걸려요.', 'イシプ プンッチュム コルリョヨ', '20分くらいかかります。', '네, 괜찮아요.', 'ネ、ケンチャナヨ', 'はい、大丈夫です。'],
      ['다 왔어요. 여기예요.', 'タ ワッソヨ。ヨギエヨ', '着きました。ここです。', '카드 돼요?', 'カドゥ デヨ?', 'カードは使えますか?']] },
    { icon: '🚶', title: '道をたずねる', who: '通りの人', turns: [
      ['도와드릴까요?', 'トワドゥリルッカヨ?', 'お手伝いしましょうか?', '지하철역이 어디예요?', 'チハチョルリョギ オディエヨ?', '地下鉄の駅はどこですか?'],
      ['이쪽으로 쭉 가세요.', 'イッチョグロ チュク カセヨ', 'こちらへまっすぐ行ってください。', '여기서 멀어요?', 'ヨギソ モロヨ?', 'ここから遠いですか?'],
      ['아니요, 걸어서 오 분이에요.', 'アニヨ、コロソ オ ブニエヨ', 'いいえ、歩いて5分です。', '오른쪽이에요?', 'オルンッチョギエヨ?', '右側ですか?'],
      ['네, 은행 옆에 있어요.', 'ネ、ウネン ヨペ イッソヨ', 'はい、銀行のとなりにあります。', '정말 감사합니다.', 'チョンマル カムサハムニダ', '本当にありがとうございます。'],
      ['아니에요. 조심히 가세요.', 'アニエヨ。チョシミ カセヨ', 'いいえ。お気をつけて。', '안녕히 계세요.', 'アンニョンヒ ゲセヨ', 'さようなら。']] },
    { icon: '🤝', title: 'はじめて会う人と', who: 'ミンジさん', turns: [
      ['안녕하세요. 저는 민지예요.', 'アンニョンハセヨ。チョヌン ミンジエヨ', 'こんにちは。私はミンジです。', '만나서 반가워요.', 'マンナソ パンガウォヨ', 'お会いできてうれしいです。'],
      ['어디에서 오셨어요?', 'オディエソ オショッソヨ?', 'どこから来ましたか?', '일본에서 왔어요.', 'イルボネソ ワッソヨ', '日本から来ました。'],
      ['한국은 처음이에요?', 'ハンググン チョウミエヨ?', '韓国は初めてですか?', '네, 처음이에요.', 'ネ、チョウミエヨ', 'はい、初めてです。'],
      ['한국말 잘하시네요.', 'ハングンマル チャラシネヨ', '韓国語がお上手ですね。', '아직 멀었어요.', 'アジク モロッソヨ', 'まだまだです。'],
      ['한국 음식 좋아하세요?', 'ハングク ウムシク チョアハセヨ?', '韓国料理は好きですか?', '네, 정말 좋아해요.', 'ネ、チョンマル チョアヘヨ', 'はい、大好きです。']] }
  ];
  /* 場面の1回分を、教材と同じ並び(5=相手、6=あなた、1=お手本、2=カタカナ、4=日本語)に直す */
  function sceneRows(sc) {
    return sc.turns.map(function (t) {
      var r = [sc.icon + ' ' + sc.title, t[3], t[4], '', t[5], t[0], t[3]];
      r.scene = sc; r.pk = t[1]; r.pj = t[2]; return r;
    });
  }
  var el = {}, st = { rows: [], i: 0, token: 0, rec: null, voice: null, cat: '' };

  function $(id) { return document.getElementById(id); }
  function mk(tag, css, txt) { var n = document.createElement(tag); if (css) n.style.cssText = css; if (txt != null) n.textContent = txt; return n; }
  function btn(txt, css, fn) { var b = mk('button', 'min-height:54px;font-size:20px;font-weight:900;border-radius:14px;' + css, txt); b.type = 'button'; b.onclick = fn; return b; }

  function lessons() { return window.LESSONS || {}; }
  function pool(cat) { return (lessons()[cat] || []).filter(function (r) { return r && r[5] && r[6]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function voice() {
    if (st.voice) return st.voice;
    var vs = (synth && synth.getVoices && synth.getVoices()) || [];
    st.voice = vs.filter(function (v) { return /^ko/i.test(v.lang); })[0] || null;
    return st.voice;
  }
  /* スマホでは、開いてすぐは声の一覧が空のことがある。少し待ってから話す */
  function voicesReady() {
    return new Promise(function (resolve) {
      if (!synth || !synth.getVoices || synth.getVoices().length) return resolve();
      var done = false; function fin() { if (!done) { done = true; resolve(); } }
      if (synth.addEventListener) synth.addEventListener('voiceschanged', fin, { once: true });
      setTimeout(fin, 1200);
    });
  }
  function say(text, rate) {
    var my = st.token;
    return voicesReady().then(function () { return my === st.token ? speak(text, rate) : false; });
  }
  function speak(text, rate) {
    return new Promise(function (resolve) {
      if (!synth || !voice()) return resolve(false);
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; u.voice = voice(); u.rate = rate || 0.85;
      var done = false; function fin() { if (!done) { done = true; resolve(true); } }
      u.onend = fin; u.onerror = fin; setTimeout(fin, 12000);
      synth.cancel(); synth.speak(u);
    });
  }

  function norm(s) { return String(s || '').replace(/2\s*(명|개)/g, '두$1').replace(/[\s.,!?。、？！~〜]/g, ''); }
  function sim(a, b) {
    a = norm(a); b = norm(b);
    if (!a || !b) return 0;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) { d[0][j] = j; }
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return 1 - d[a.length][b.length] / Math.max(a.length, b.length);
  }

  function saveStat(ok, cat) {
    try {
      var s = JSON.parse(localStorage.getItem(STAT) || '{}');
      s.total = (s.total || 0) + 1; s.ok = (s.ok || 0) + (ok ? 1 : 0);
      s.cat = s.cat || {}; s.cat[cat] = s.cat[cat] || { t: 0, ok: 0 };
      s.cat[cat].t++; if (ok) s.cat[cat].ok++;
      localStorage.setItem(STAT, JSON.stringify(s));
    } catch (e) {}
  }

  function show(parts) { el.body.innerHTML = ''; parts.forEach(function (p) { el.body.appendChild(p); }); }
  function bubble(who, ko, extra, name) {
    var b = mk('div', 'background:' + (who === 'A' ? '#eef4ff' : '#eaf6ee') + ';border-radius:16px;padding:12px 14px;margin:8px 0');
    b.appendChild(mk('div', 'font-size:14px;font-weight:800;color:#5a6b7d', who === 'A' ? (name || '相手') : 'あなたの答え(お手本)'));
    b.appendChild(mk('div', 'font-size:clamp(26px,7vw,34px);font-weight:900;color:#211d19;line-height:1.3', ko));
    if (extra && extra.kana) {   // 場面: カタカナと日本語を別の行に、大きめに出す
      b.appendChild(mk('div', 'font-size:21px;font-weight:800;color:#211d19;margin-top:6px;line-height:1.4', extra.kana));
      b.appendChild(mk('div', 'font-size:18px;font-weight:700;color:#4a4a4a;margin-top:4px;line-height:1.4', extra.ja));
    } else if (extra) b.appendChild(mk('div', 'font-size:17px;font-weight:700;color:#444;margin-top:4px', extra));
    return b;
  }

  /* ---- 画面 ---- */
  function menu() {
    st.token++; if (synth) try { synth.cancel(); } catch (e) {}
    var items = [mk('div', 'font-size:20px;font-weight:900;margin:6px 0 4px', '🎭 場面をえらんで話す')];
    items.push(mk('div', 'font-size:16px;font-weight:700;color:#555;margin:0 0 6px', '相手と5回、やりとりします'));
    SCENES.forEach(function (sc) {
      items.push(btn(sc.icon + ' ' + sc.title, 'width:100%;margin:6px 0;border:0;background:#2f6f4f;color:#fff;text-align:left;padding:0 18px', function () { startScene(sc); }));
    });
    items.push(mk('div', 'font-size:20px;font-weight:900;margin:20px 0 4px', '💬 いつもの会話れんしゅう'));
    var any = false;
    Object.keys(LABEL).forEach(function (k) {
      var n = pool(k).length; if (!n) return; any = true;
      items.push(btn(LABEL[k] + '(' + n + ')', 'width:100%;margin:6px 0;border:3px solid #2f6f4f;background:#fff;color:#2f6f4f', function () { start(k); }));
    });
    if (!any) items.push(mk('div', 'font-size:18px;color:#a33;font-weight:800', '練習できる会話が見つかりません'));
    show(items);
  }

  function startScene(sc) { st.scene = sc; st.cat = 'scene'; st.rows = sceneRows(sc); st.i = 0; ask(); }

  function start(cat) {
    st.scene = null; st.cat = cat; st.rows = shuffle(pool(cat)).slice(0, 5); st.i = 0; ask();
  }

  function partner(r) { return bubble('A', r[5], r.scene ? { kana: r.pk, ja: r.pj } : '', r.scene && r.scene.who); }

  function ask() {
    var my = ++st.token;
    if (st.i >= st.rows.length) return finish();
    var r = st.rows[st.i];
    var status = mk('div', 'font-size:19px;font-weight:900;text-align:center;margin:6px 0;color:#2f6f4f', '👂 相手の話を聞きます');
    var hint = mk('div', 'display:none;font-size:18px;font-weight:700;background:#fff7dd;border-radius:12px;padding:10px;margin:6px 0;line-height:1.5');
    if (r.scene) hint.style.fontSize = '23px';
    hint.textContent = 'ヒント:' + (r.scene ? r[2] : r[2] ? r[2] + '(' + (r[4] || '') + ')' : (r[4] || ''));
    var todo = r.scene ? mk('div', 'font-size:21px;font-weight:900;background:#fff7dd;border-radius:12px;padding:10px 12px;margin:6px 0;line-height:1.5', 'こう言いましょう:' + r[4]) : null;
    var result = mk('div', 'font-size:20px;font-weight:900;text-align:center;min-height:30px;margin:6px 0');
    var row = mk('div', 'display:flex;gap:8px;margin-top:6px');
    var speak = btn(SR ? '🎤 話す' : '🎤 言ってみる', 'flex:1;border:0;background:#2f6f4f;color:#fff', function () { answer(r, status, result, my); });
    var again = btn('🔁 もう一度聞く', 'flex:1;border:2px solid #bbb;background:#fff;color:#444;font-size:17px', function () { say(r[5], 0.8); });
    row.appendChild(speak); row.appendChild(again);
    var h = btn('💡 ヒント', 'width:100%;margin-top:6px;border:2px solid #d6a92e;background:#fff0bd;color:#4a3a10;min-height:46px;font-size:18px', function () { hint.style.display = 'block'; });
    var ans = btn('答えを聞く', 'width:100%;margin-top:6px;border:2px solid #2f6f4f;background:#fff;color:#2f6f4f;min-height:46px;font-size:18px', function () { reveal(r, my); });
    show([mk('div', 'font-size:15px;font-weight:800;color:#777', (st.i + 1) + ' / ' + st.rows.length + '　' + (r[0] || '')), partner(r), status].concat(todo ? [todo] : [], [row, hint, h, result, ans]));
    say(r[5], 0.8).then(function (ok) {
      if (my !== st.token) return;
      status.textContent = ok ? '🎤 あなたの番です。答えてみましょう' : '🎤 あなたの番です(この端末では声が出ません。文を見て答えてください)';
    });
  }

  function answer(r, status, result, my) {
    if (!SR) { status.textContent = '🎤 声に出して答えたら「答えを聞く」を押してください'; return; }
    try { if (synth) synth.cancel(); } catch (e) {}
    var rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = false; rec.maxAlternatives = 3;
    status.textContent = '🎤 聞いています…';
    var got = false;
    rec.onresult = function (e) {
      got = true;
      var best = 0, said = '';
      for (var k = 0; k < e.results[0].length; k++) {
        var t = e.results[0][k].transcript, s = sim(t, r[6]);
        if (s >= best) { best = s; said = t; }
      }
      var ok = best >= 0.7;
      saveStat(ok, st.cat);
      result.style.color = ok ? '#2f6f4f' : '#b5481f';
      result.textContent = (ok ? '🎉 いいですね!' : '👀 もう少し') + '(聞こえた言葉:' + said + ')';
      status.textContent = ok ? '' : '「答えを聞く」でお手本を確かめましょう';
      if (ok) setTimeout(function () { reveal(r, my); }, 700);
    };
    rec.onerror = function () { status.textContent = '聞き取れませんでした。もう一度「話す」を押してください'; };
    rec.onend = function () { if (!got && status.textContent === '🎤 聞いています…') status.textContent = '聞き取れませんでした。もう一度「話す」を押してください'; };
    try { rec.start(); } catch (e) {}
  }

  function reveal(r, my) {
    if (my !== st.token) return;
    var nx = btn(st.i + 1 >= st.rows.length ? '終わる' : '次へ ▶', 'width:100%;margin-top:10px;border:0;background:#2f6f4f;color:#fff', function () { st.i++; ask(); });
    var rp = btn('🔊 お手本をもう一度', 'width:100%;margin-top:6px;border:2px solid #2f6f4f;background:#fff;color:#2f6f4f;min-height:46px;font-size:18px', function () { say(r[6], 0.7); });
    show([mk('div', 'font-size:15px;font-weight:800;color:#777', (st.i + 1) + ' / ' + st.rows.length + '　' + (r[0] || '')), partner(r), bubble('B', r[6], r.scene ? { kana: r[2], ja: r[4] } : (r[2] && r[6] === r[1] ? r[2] + '　' : '') + (r[4] && r[6] === r[1] ? r[4] : '')), rp, nx]);
    say(r[6], 0.7);
  }

  /* 文をコピーしてGeminiを開くだけ。ここから音声や文章を送ることはない */
  function gemText(sc) {
    return '韓国語会話の練習相手をしてください。あなたは「' + sc.who + '」の役です。場面:' + sc.title + '。私は韓国語の初心者です。短くてやさしい韓国語で、1文ずつ話しかけてください。韓国語の下に、カタカナの読みと日本語の意味をつけてください。私が答えたら会話を続けてください。私の韓国語がおかしいときは、日本語でやさしく1行だけ直し方を教えてください。では、あなたから話しかけて始めてください。';
  }
  function finishScene() {
    var sc = st.scene, msg = mk('div', '');
    var gem = btn('🤖 Geminiと自由に話す', 'width:100%;margin-top:10px;border:3px solid #3b5fa8;background:#fff;color:#3b5fa8', function () {
      var t = gemText(sc);
      function note(ok) {
        msg.innerHTML = '';
        msg.appendChild(mk('div', 'font-size:18px;font-weight:800;background:#eef4ff;border-radius:12px;padding:10px 12px;margin-top:8px;line-height:1.6',
          ok ? '文をコピーしました。Geminiが開いたら、入力する所を長く押して「貼り付け」→ 送信です。' : '下の文を長く押してコピーし、Geminiに貼り付けてください。'));
        if (!ok) { var a = mk('textarea', 'width:100%;min-height:140px;font-size:16px;margin-top:6px'); a.readOnly = true; a.value = t; msg.appendChild(a); }
      }
      var open = function () { window.open('https://gemini.google.com/app', '_blank', 'noopener'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { note(true); open(); }, function () { note(false); });
      else note(false);
    });
    show([mk('div', 'font-size:46px;text-align:center', '🎉'), mk('div', 'font-size:24px;font-weight:900;text-align:center', 'おつかれさまでした'),
      mk('div', 'font-size:18px;text-align:center;color:#555;margin:6px 0', sc.icon + ' ' + sc.title + ' ができました'),
      btn('もう一度', 'width:100%;margin-top:10px;border:0;background:#2f6f4f;color:#fff', function () { startScene(sc); }),
      btn('ほかの場面', 'width:100%;margin-top:6px;border:2px solid #bbb;background:#fff;color:#444;font-size:18px', menu), gem, msg]);
  }

  function finish() {
    if (st.scene) return finishScene();
    var s = {}; try { s = JSON.parse(localStorage.getItem(STAT) || '{}'); } catch (e) {}
    show([mk('div', 'font-size:46px;text-align:center', '🎉'), mk('div', 'font-size:24px;font-weight:900;text-align:center', 'おつかれさまでした'),
      mk('div', 'font-size:17px;text-align:center;color:#555;margin:6px 0', s.total ? ('これまでの声での判定:' + s.ok + ' / ' + s.total + ' 回 よくできました') : ''),
      btn('もう一度(別の会話)', 'width:100%;margin-top:10px;border:0;background:#2f6f4f;color:#fff', function () { start(st.cat); }),
      btn('場面を選びなおす', 'width:100%;margin-top:6px;border:2px solid #bbb;background:#fff;color:#444;font-size:18px', menu)]);
  }

  function build() {
    var ov = mk('div', 'position:fixed;inset:0;z-index:99991;background:rgba(0,0,0,.55);display:none;align-items:flex-end;justify-content:center');
    var box = mk('div', 'background:#fff;width:100%;max-width:560px;border-radius:18px 18px 0 0;padding:14px 16px 20px;max-height:94vh;overflow:auto');
    var head = mk('div', 'display:flex;justify-content:space-between;align-items:center');
    head.appendChild(mk('div', 'font-size:20px;font-weight:900;color:#2f6f4f', '💬 会話れんしゅう'));
    var close = btn('閉じる', 'min-height:42px;font-size:16px;padding:0 14px;border:2px solid #bbb;background:#fff;color:#444', function () { st.token++; try { synth && synth.cancel(); } catch (e) {} ov.style.display = 'none'; });
    head.appendChild(close);
    el.body = mk('div', '');
    box.appendChild(head); box.appendChild(el.body); ov.appendChild(box); document.body.appendChild(ov);

    var open = mk('button', 'display:block;margin:8px auto;min-height:52px;padding:0 22px;font-size:20px;font-weight:900;border:3px solid #2f6f4f;border-radius:14px;background:#fff;color:#2f6f4f', '💬 会話れんしゅう');
    open.type = 'button'; open.id = 'roleOpenBtn';
    open.onclick = function () { ov.style.display = 'flex'; el.body.style.zoom = document.body.classList.contains('largeText') ? '1.15' : ''; menu(); };
    var anchor = $('gapOpenBtn') || $('kanaDetail') || document.querySelector('.jaBlock');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(open, anchor.nextSibling);
    else { open.style.cssText += ';position:fixed;right:10px;bottom:130px;z-index:9990'; document.body.appendChild(open); }
  }

  function init() { setTimeout(function () { try { build(); } catch (e) {} }, 600); }
  window.KOR_ROLE_TEST = { sim: sim };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
