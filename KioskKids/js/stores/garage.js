/*
 * 자동차 정비소 작업 패널
 *
 * ┌──────────────── 상단 바 (처음으로 · AUTO CARE) ────────────────┐
 * │ ① 리프트 현황판: 1~4번 리프트, 차량번호와 상태                  │
 * │ ② 차량 진단: [옆모습] 부서진 차 그림 / [점검표] 부위별 결과     │
 * │ ③ 작업 항목: 6개 버튼 (누르면 고쳐짐), 진행률                  │
 * │ ④ 조작: 옆모습 / 점검표 화면 전환 · 출고                       │
 * └──────────────────────────────────────────────────────────────┘
 *
 * 놀이 흐름: 리프트 선택 → 진단 시작 → 빨간 곳 확인 → 작업 버튼 눌러 고치기 → 출고 → 새 차
 */
Object.assign(window.ICONS, (function () {
  function svg(body) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  return {
    wrench: svg('<path d="M14.5 5.5a4 4 0 0 0 4.9 4.9l-9 9a2 2 0 0 1-2.8-2.8l9-9a4 4 0 0 1-2.1-2.1z"/><path d="M14.5 5.5 17 3l1 3 3 1-2.5 2.5"/>'),
    door:   svg('<path d="M5 20V9l5-5h9v16z"/><path d="M5.5 10h13.5M15 14h2"/>'),
    tire:   svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3.5v5M12 15.5v5M3.5 12h5M15.5 12h5"/>'),
    glass:  svg('<path d="M4 18 7 6h10l3 12z"/><path d="M10 9l1.5 3-2 2.5M14 10l-1 2.5"/>'),
    bumper: svg('<path d="M3 10h18v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M7 13h10"/>'),
    light:  svg('<path d="M9 6a6 6 0 0 0 0 12h3V6z"/><path d="M15 8h5M15 12h6M15 16h5"/>'),
    engine: svg('<path d="M5 9h3l1-2h5l1 2h2v3h2v-2h2v6h-2v-2h-2v3h-3l-1 2H8v-2H5z"/><path d="M5 12H3v3h2"/>'),
    side:   svg('<path d="M3 15v-3l2-1 3-4h7l4 4 2 1v3z"/><circle cx="7.5" cy="16" r="2"/><circle cx="16.5" cy="16" r="2"/>'),
    list:   svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
    scan:   svg('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 12h8"/>')
  };
})());

/*
 * 자동차 그림의 부품. key = SVG 안의 그룹(p-<key>), task = 고치는 작업 항목 id.
 * x, y = 진단 후 빨간 이름표가 붙는 위치 (SVG 좌표)
 */
var GARAGE_PARTS = [
  { key: 'doorR',  task: 'door',   name: '뒷문',   x: 170, y: 118 },
  { key: 'doorF',  task: 'door',   name: '앞문',   x: 246, y: 118 },
  { key: 'wheelR', task: 'wheel',  name: '뒷바퀴', x: 70,  y: 192 },
  { key: 'wheelF', task: 'wheel',  name: '앞바퀴', x: 344, y: 192 },
  { key: 'glass',  task: 'glass',  name: '유리창', x: 216, y: 42 },
  { key: 'bumper', task: 'bumper', name: '범퍼',   x: 372, y: 166 },
  { key: 'light',  task: 'light',  name: '라이트', x: 366, y: 88 },
  { key: 'engine', task: 'engine', name: '엔진',   x: 316, y: 58 }
];

App.screens.garage = function (root) {
  var store = App.state.store;
  var SCAN_MS = 2000;

  /* ---------- 상태 ---------- */
  var nextCar = 0;
  function takeCar() {
    var c = store.cars[nextCar % store.cars.length];
    nextCar += 1;
    return { car: c, damage: randomDamage(), done: [], diagnosed: false, empty: false };
  }
  function randomDamage() {
    var keys = GARAGE_PARTS.map(function (p) { return p.key; });
    var n = store.damageMin + Math.floor(Math.random() * (store.damageMax - store.damageMin + 1));
    var picked = [];
    while (picked.length < n && keys.length) {
      picked.push(keys.splice(Math.floor(Math.random() * keys.length), 1)[0]);
    }
    return picked;
  }

  function emptyBay() { return { empty: true, done: [], damage: [] }; }

  // 처음에는 모든 리프트가 비어 있고, [새 차 받기]로 시작한다
  var bays = [];
  for (var i = 0; i < store.bayCount; i++) bays.push(emptyBay());
  var sel = 0;              // 선택한 리프트
  var view = 'side';        // 'side' 옆모습 | 'list' 점검표
  var scanning = false;
  var justFixed = null;     // 방금 고친 작업 id (제자리로 돌아가는 움직임용)
  var timer = null;

  /* ---------- 계산 ---------- */
  function partOf(key) { return GARAGE_PARTS.find(function (p) { return p.key === key; }); }
  function isBroken(bay, key) {                       // 부품이 지금 부서져 있나
    return bay.damage.indexOf(key) >= 0 && bay.done.indexOf(partOf(key).task) < 0;
  }
  function brokenParts(bay) {
    return bay.damage.filter(function (k) { return isBroken(bay, k); });
  }
  function needsTask(bay, taskId) {
    return bay.damage.some(function (k) { return partOf(k).task === taskId && isBroken(bay, k); });
  }
  function bayStatus(bay) {
    if (bay.empty) return { text: '빈 자리', cls: 'empty' };
    if (!bay.done.length) return { text: '대기', cls: 'wait' };
    return brokenParts(bay).length ? { text: '작업중', cls: 'work' } : { text: '완료', cls: 'ok' };
  }

  /* ---------- 그리기 ---------- */
  root.innerHTML = storeBar('home', '처음으로', store) + '<div class="g-body"></div>';
  var body = root.querySelector('.g-body');

  function render() {
    var bay = bays[sel];
    body.innerHTML =
      renderBays() +
      (bay.empty ? renderEmpty() : renderDiag(bay) + renderTasks(bay)) +
      renderActions(bay);
    justFixed = null;
  }

  /* ① 리프트 현황판 */
  function renderBays() {
    return '<section class="g-bays">' + bays.map(function (b, i) {
      var st = bayStatus(b);
      return '<button class="g-bay pressable' + (i === sel ? ' on' : '') + '" data-act="bay" data-i="' + i + '">' +
          '<span class="g-bay-no">' + (i + 1) + '번 리프트</span>' +
          '<span class="g-bay-plate">' + (b.empty ? '—' : App.esc(b.car.plate)) + '</span>' +
          '<span class="g-chip ' + st.cls + '">' + st.text + '</span>' +
        '</button>';
    }).join('') + '</section>';
  }

  /* ② 차량 진단 (옆모습 또는 점검표) */
  function renderDiag(bay) {
    var c = bay.car;
    return '<section class="g-panel g-diag">' +
        '<header class="g-head">' +
          '<div><b>' + App.esc(c.plate) + '</b><span>' + App.esc(c.model) + ' · ' + c.km.toLocaleString('ko-KR') + 'km</span></div>' +
          '<button class="g-scan-btn pressable" data-act="scan"' + (scanning ? ' disabled' : '') + '>' + App.icon('scan') + '<span>' + (bay.diagnosed ? '다시 진단' : '진단 시작') + '</span></button>' +
        '</header>' +
        (view === 'side' ? renderSide(bay) : renderList(bay)) +
        (scanning ? '<div class="g-scanning"><div class="spinner"></div><b>진단 중입니다</b></div>' : '') +
      '</section>';
  }

  function renderSide(bay) {
    var left = brokenParts(bay).length;
    var msg = !bay.diagnosed ? '진단을 시작해주세요'
            : left ? '빨간 곳을 고쳐주세요'
            : '수리가 모두 끝났습니다';
    return '<div class="g-side' + (bay.diagnosed ? ' diagnosed' : '') + '">' +
        carSide(bay) +
        '<div class="g-side-msg' + (bay.diagnosed && !left ? ' ok' : '') + '">' + msg + '</div>' +
      '</div>';
  }

  /*
   * 옆에서 본 자동차 (오른쪽이 앞). viewBox 400 x 210
   * 부품마다 <g class="part p-<key>"> 로 나뉘어 있고, 고장 나면 .broken, 진단 후에는 .mark 가 붙는다.
   */
  function carSide(bay) {
    function cls(key) {
      var part = partOf(key);
      var broken = isBroken(bay, key);
      return 'part p-' + key +
        (broken ? ' broken' : '') +
        (broken && bay.diagnosed ? ' mark' : '') +
        (justFixed && part.task === justFixed && bay.damage.indexOf(key) >= 0 ? ' just-fixed' : '');
    }
    function wheel(key, cx) {
      return '<g class="' + cls(key) + '">' +
          '<circle class="tire" cx="' + cx + '" cy="152" r="28"/>' +
          '<circle class="rim" cx="' + cx + '" cy="152" r="13"/>' +
          '<circle class="hub" cx="' + cx + '" cy="152" r="4"/>' +
        '</g>';
    }
    function tag(key) {
      if (!(bay.diagnosed && isBroken(bay, key))) return '';
      var p = partOf(key), w = p.name.length * 15 + 18;
      return '<g class="g-tag"><rect x="' + (p.x - w / 2) + '" y="' + (p.y - 13) + '" width="' + w + '" height="26" rx="13"/>' +
        '<text x="' + p.x + '" y="' + (p.y + 5) + '">' + p.name + '</text></g>';
    }
    var color = App.esc(bay.car.color);

    return '<svg class="g-car-side" viewBox="10 30 384 178" aria-hidden="true">' +
        '<ellipse class="shadow" cx="200" cy="182" rx="180" ry="8"/>' +
        /* 바퀴 들어가는 자리 (바퀴가 빠지면 보임) */
        '<path class="well" d="M64 152 A32 32 0 0 1 128 152 Z"/><path class="well" d="M284 152 A32 32 0 0 1 348 152 Z"/>' +
        /* 문이 떨어지면 보이는 차 안쪽 */
        '<path class="inside" d="M134 92 H280 V146 H134 Z"/>' +
        /* 차체 */
        '<path class="body" style="fill:' + color + '" d="M24 152 L24 112 Q24 100 38 98 L118 94 L150 60 Q156 54 166 54 L258 54 Q270 54 278 62 L310 94 L360 100 Q378 104 378 120 L378 152 L350 152 A34 34 0 0 0 282 152 L130 152 A34 34 0 0 0 62 152 Z"/>' +
        '<path class="taillight" d="M24 106 L34 104 L34 116 L24 116 Z"/>' +
        /* 유리창 */
        '<g class="' + cls('glass') + '">' +
          '<path class="paint glass-pane" d="M156 64 L204 64 L204 90 L136 90 Z"/>' +
          '<path class="paint glass-pane" d="M212 64 L262 64 Q268 64 272 70 L292 90 L212 90 Z"/>' +
          '<path class="crack" d="M170 66 L178 76 L172 82 L182 88 M230 66 L238 74 L232 80 L246 88 M238 74 L252 70"/>' +
        '</g>' +
        /* 엔진 (보닛) */
        '<g class="' + cls('engine') + '">' +
          '<path class="paint hood" style="fill:' + color + '" d="M296 94 L360 100 Q376 104 377 116 L296 116 Z"/>' +
          '<g class="smoke"><circle cx="330" cy="88" r="7"/><circle cx="342" cy="78" r="9"/><circle cx="356" cy="70" r="7"/></g>' +
        '</g>' +
        /* 문 */
        '<g class="' + cls('doorR') + '">' +
          '<path class="paint door" style="fill:' + color + '" d="M134 92 H206 V146 H134 Z"/>' +
          '<path class="handle" d="M184 104 h12"/>' +
        '</g>' +
        '<g class="' + cls('doorF') + '">' +
          '<path class="paint door" style="fill:' + color + '" d="M210 92 H280 V146 H210 Z"/>' +
          '<path class="handle" d="M258 104 h12"/>' +
        '</g>' +
        /* 라이트 */
        '<g class="' + cls('light') + '">' +
          '<path class="paint lamp" d="M364 106 L378 108 L378 120 L362 118 Z"/>' +
          '<path class="crack" d="M366 108 L371 113 L368 118"/>' +
        '</g>' +
        /* 범퍼 (앞·뒤) */
        '<g class="' + cls('bumper') + '">' +
          '<rect class="paint bumper bumper-rear" x="18" y="134" width="26" height="16" rx="5"/>' +
          '<rect class="paint bumper bumper-front" x="356" y="134" width="28" height="16" rx="5"/>' +
        '</g>' +
        /* 바퀴 */
        wheel('wheelR', 96) + wheel('wheelF', 316) +
        /* 진단 후 빨간 이름표 */
        GARAGE_PARTS.map(function (p) { return tag(p.key); }).join('') +
      '</svg>';
  }

  function renderList(bay) {
    var rows = store.tasks.map(function (t) {
      var bad = bay.damage.filter(function (k) { return partOf(k).task === t.id && isBroken(bay, k); })
                          .map(function (k) { return partOf(k).name; });
      var d = bay.diagnosed;
      var cls = !d ? 'none' : bad.length ? 'warn' : 'ok';
      return '<li class="g-check ' + cls + '"><span class="g-dot"></span><span class="g-check-name">' + t.name.split(' ')[0] + '</span>' +
        '<span class="g-check-val">' + (!d ? '--' : bad.length ? bad.join('·') + ' 고장' : '정상') + '</span></li>';
    }).join('');
    return '<ul class="g-checks">' + rows + '</ul>';
  }

  /* ③ 작업 항목 */
  function renderTasks(bay) {
    var total = store.tasks.length, n = bay.done.length;
    var tiles = store.tasks.map(function (t) {
      var done = bay.done.indexOf(t.id) >= 0;
      var need = bay.diagnosed && needsTask(bay, t.id);
      return '<button class="g-task pressable' + (done ? ' done' : '') + (need ? ' need' : '') + '" data-act="task" data-id="' + t.id + '">' +
          '<span class="g-task-icon">' + App.icon(t.icon) + '</span>' +
          '<span class="g-task-name">' + t.name + '</span>' +
          '<span class="g-task-mark">' + (done ? App.icon('check') : '') + '</span>' +
        '</button>';
    }).join('');
    return '<section class="g-panel g-tasks">' +
        '<header class="g-head"><div><b>작업 항목</b><span>' + n + ' / ' + total + ' 완료</span></div>' +
          '<div class="g-progress"><i style="width:' + (n / total * 100) + '%"></i></div></header>' +
        '<div class="g-task-grid">' + tiles + '</div>' +
      '</section>';
  }

  /* 빈 리프트 */
  function renderEmpty() {
    return '<section class="g-panel g-empty">' +
        '<p>리프트가 비어 있습니다</p>' +
        '<button class="btn-main pressable" data-act="carIn">새 차 받기</button>' +
      '</section>';
  }

  /* ④ 조작: 화면 전환 + 출고 */
  function renderActions(bay) {
    var off = bay.empty || scanning;
    function viewBtn(v, icon, label) {
      return '<button class="g-view-btn pressable' + (view === v ? ' on' : '') + '" data-act="view" data-v="' + v + '"' + (off ? ' disabled' : '') + '>' + App.icon(icon) + '<span>' + label + '</span></button>';
    }
    return '<section class="g-actions">' +
        '<div class="g-views">' + viewBtn('side', 'side', '옆모습') + viewBtn('list', 'list', '점검표') + '</div>' +
        '<button class="btn-main pressable g-out" data-act="carOut"' + (off || !bay.done.length ? ' disabled' : '') + '>출고하기</button>' +
      '</section>';
  }

  /* ---------- 동작 ---------- */
  App.onAct(root, {
    home: function () { App.goHome(); },
    bay: function (el) {
      if (scanning) return;
      sel = Number(el.dataset.i);
      render();
    },
    view: function (el) { view = el.dataset.v; render(); },
    scan: function () {
      scanning = true;
      render();
      timer = setTimeout(function () {
        scanning = false;
        bays[sel].diagnosed = true;
        App.beep('done');
        render();
      }, SCAN_MS);
    },
    task: function (el) {
      var bay = bays[sel], id = el.dataset.id, at = bay.done.indexOf(id);
      if (at >= 0) {
        bay.done.splice(at, 1);
      } else {
        bay.done.push(id);
        justFixed = id;
      }
      render();
    },
    carOut: function () {
      bays[sel] = emptyBay();
      App.beep('done');
      render();
    },
    carIn: function () { bays[sel] = takeCar(); render(); }
  });

  render();
  return function cleanup() { clearTimeout(timer); };
};
