// 커스텀 맵 편집기(golf-editor)에서 저장한 코스를 기존 폰스윙 골프(EXTRA_COURSES)에 자동 주입
(function () {
  if (typeof window === 'undefined' || typeof EXTRA_COURSES === 'undefined') return;
  const STORE_KEY = 'golfCustomMapsV1';
  let list = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    list = Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    list = [];
  }

  // grid(GW x GH) → 게임용 홀 객체({par,len,lad,c,hp,gp,b,l,r}) 변환
  function gridToHole(m) {
    const gw = m.gw || 70, gh = m.gh || 120;
    const grid = m.grid || [];
    const par = Number(m.par) || 4;
    const len = Number(m.lengthM) || 400;
    const tee = m.tee || { x: Math.round(gw / 2), y: gh - 14 };
    const pin = m.pin || { x: Math.round(gw / 2), y: 18 };
    const dPx = Math.max(10, Math.hypot(pin.x - tee.x, pin.y - tee.y));
    const scaleM = len / dPx; // meters per grid cell

    // 좌표 변환: tee = (0,0), 위쪽(-y)이 +Y(홀 방향)
    const toWorld = (gx, gy) => [
      Math.round((gx - tee.x) * scaleM * 10) / 10,
      Math.round((tee.y - gy) * scaleM * 10) / 10,
    ];

    // 중심선 샘플링 (tee → pin, 25분할)
    const c = [];
    const hp = [];
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sx = tee.x + (pin.x - tee.x) * t;
      const sy = tee.y + (pin.y - tee.y) * t;
      // 해당 y 행 근처에서 페어웨이(2) 중심과 폭 탐색
      const ry = Math.max(0, Math.min(gh - 1, Math.round(sy)));
      let minF = gw, maxF = -1;
      for (let x = 0; x < gw; x++) {
        if (grid[ry * gw + x] === 2) {
          if (x < minF) minF = x;
          if (x > maxF) maxF = x;
        }
      }
      if (maxF >= minF) {
        const cx = (minF + maxF) / 2;
        c.push(toWorld(cx, ry));
        hp.push(Math.max(8, Math.round(((maxF - minF + 1) / 2) * scaleM * 10) / 10));
      } else {
        c.push(toWorld(sx, sy));
        hp.push(14);
      }
    }
    // 티와 핀 끝점 정확히 고정
    c[0] = [0, 0];
    c[c.length - 1] = toWorld(pin.x, pin.y);

    // 연결된 벙커(3)·워터해저드(4)·그린(5) 영역 추출
    function extractBlobs(targetVal) {
      const seen = new Uint8Array(gw * gh);
      const blobs = [];
      for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
          const i = y * gw + x;
          if (seen[i] || grid[i] !== targetVal) continue;
          const q = [i];
          seen[i] = 1;
          let minX = x, maxX = x, minY = y, maxY = y, cnt = 0;
          while (q.length) {
            const cur = q.pop();
            const cx = cur % gw, cy = (cur - cx) / gw;
            cnt++;
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;
            if (cx > 0 && !seen[cur - 1] && grid[cur - 1] === targetVal) { seen[cur - 1] = 1; q.push(cur - 1); }
            if (cx < gw - 1 && !seen[cur + 1] && grid[cur + 1] === targetVal) { seen[cur + 1] = 1; q.push(cur + 1); }
            if (cy > 0 && !seen[cur - gw] && grid[cur - gw] === targetVal) { seen[cur - gw] = 1; q.push(cur - gw); }
            if (cy < gh - 1 && !seen[cur + gw] && grid[cur + gw] === targetVal) { seen[cur + gw] = 1; q.push(cur + gw); }
          }
          if (cnt < 3) continue;
          const [wx, wy] = toWorld((minX + maxX) / 2, (minY + maxY) / 2);
          const rx = Math.max(2, Math.round(((maxX - minX + 1) / 2) * scaleM * 10) / 10);
          const ry = Math.max(2, Math.round(((maxY - minY + 1) / 2) * scaleM * 10) / 10);
          blobs.push([wx, wy, rx, ry, 0]);
        }
      }
      return blobs;
    }

    const bunkers = extractBlobs(3);
    const waters = extractBlobs(4);
    const greens = extractBlobs(5);
    const gRad = greens.length ? Math.max(8, Math.min(26, Math.round((greens[0][2] + greens[0][3]) / 2))) : 14;

    return {
      par,
      len,
      lad: Math.max(80, Math.round(len * 0.85)),
      c,
      hp,
      b: bunkers,
      l: waters,
      r: gRad,
      cp: [],
      ip: [],
      customName: m.name || '커스텀 홀',
    };
  }

  // 저장된 각 커스텀 맵을 개별 1홀 코스로 등록 + 전체 모음 코스도 등록
  const allHoles = [];
  list.forEach((m, idx) => {
    try {
      const h = gridToHole(m);
      allHoles.push(h);
      EXTRA_COURSES['custom_map_' + idx] = {
        nm: '🎨 ' + (m.name || ('나만의 맵 ' + (idx + 1))),
        custom: true,
        holes: [h],
      };
    } catch (_) {}
  });
  if (allHoles.length > 1) {
    EXTRA_COURSES['custom_pack_all'] = {
      nm: '🎨 내 편집 맵 모음 (' + allHoles.length + '홀)',
      custom: true,
      holes: allHoles,
    };
  }

  // EXTRA_MAP 및 코스 선택 창(#club18Wrap)에 '내 편집 맵' 자동 노출
  function attachToUI() {
    if (typeof EXTRA_MAP !== 'undefined') {
      list.forEach((m, idx) => {
        const k = 'custom_map_' + idx;
        EXTRA_MAP[k] = [[k], '🎨 ' + (m.name || ('나만의 맵 ' + (idx + 1)))];
      });
      if (allHoles.length > 1) {
        EXTRA_MAP['custom_pack_all'] = [['custom_pack_all'], '🎨 내 편집 맵 모음 (' + allHoles.length + '홀)'];
      }
    }
    const wrap = document.getElementById('club18Wrap');
    if (!wrap || document.getElementById('customMapsAcc')) return;
    const acc = document.createElement('details');
    acc.className = 'cAcc';
    acc.id = 'customMapsAcc';
    acc.open = true;
    acc.innerHTML = `<summary>🎨 내가 편집한 맵 (${list.length}개)</summary><div class="cgrid" id="customMapsGrid" style="padding:8px"></div>`;
    const grid = acc.querySelector('#customMapsGrid');
    const makeBtn = (key, label, sub) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cBtn';
      b.dataset.part = key;
      b.style.cssText = 'padding:10px 8px;border-radius:10px;border:1.5px solid rgba(255,214,102,.55);background:rgba(255,214,102,.12);color:#ffe89e;font-weight:800;font-size:12.5px;text-align:center;cursor:pointer';
      b.innerHTML = `<div>${label}</div><small style="color:#d6eee0;font-weight:600;font-size:10.5px">${sub}</small>`;
      b.onclick = () => {
        if (typeof EXTRA_MAP !== 'undefined' && EXTRA_MAP[key]) {
          try {
            if (typeof pickPart === 'function') pickPart(key);
            else if (typeof selParts !== 'undefined') { selParts = [key]; }
            const modal = document.getElementById('courseModal');
            if (modal) modal.hidden = true;
          } catch (_) {}
        }
      };
      grid.appendChild(b);
    };
    list.forEach((m, idx) => {
      makeBtn('custom_map_' + idx, m.name || ('나만의 맵 ' + (idx + 1)), `Par ${m.par || 4} · ${m.lengthM || 400}m`);
    });
    if (allHoles.length > 1) {
      makeBtn('custom_pack_all', '전체 모음 라운드', `${allHoles.length}홀 연속`);
    }
    wrap.insertBefore(acc, wrap.firstChild);
  }

  // 라운드 도중 현재 홀 바로 편집 오버레이 (게임을 나가지 않고 현재 홀 수정)
  function attachInGameEditor() {
    const acts = document.getElementById('acts');
    if (!acts || document.getElementById('inGameEditBtn')) return;

    acts.style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';
    const btn = document.createElement('button');
    btn.id = 'inGameEditBtn';
    btn.type = 'button';
    btn.textContent = '🗺️ 맵수정';
    btn.style.cssText = 'background:rgba(255,214,102,.22);border:1.5px solid rgba(255,214,102,.65);color:#ffe89e;font-weight:900';
    acts.appendChild(btn);

    const modal = document.createElement('div');
    modal.id = 'inGameEdModal';
    modal.hidden = true;
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0b1f14;display:flex;flex-direction:column';
    modal.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#0a1f14;border-bottom:1px solid rgba(255,255,255,.15);flex-shrink:0">
        <span style="font:800 13.5px/1 'Noto Sans KR',sans-serif;color:#ffd666">🗺️ 현재 홀 맵 수정 (게임 유지)</span>
        <button id="inGameEdClose" type="button" style="min-height:34px;padding:0 13px;border-radius:9px;border:none;background:#ffd666;color:#12301f;font:800 13px/1 'Noto Sans KR',sans-serif;cursor:pointer">✕ 게임으로</button>
      </div>
      <iframe id="inGameEdFrame" style="flex:1;width:100%;border:none;background:#0b1f14" allow="autoplay"></iframe>
    `;
    document.body.appendChild(modal);

    const frame = modal.querySelector('#inGameEdFrame');
    modal.querySelector('#inGameEdClose').onclick = () => {
      modal.hidden = true;
      frame.src = 'about:blank';
    };

    const sendLiveHoleToFrame = () => {
      if (typeof window.__getCurrentGolfHole !== 'function') return;
      const info = window.__getCurrentGolfHole();
      if (!info || !info.raw) return;
      try {
        frame.contentWindow.postMessage({
          type: 'LOAD_LIVE_HOLE',
          courseKey: info.key || '',
          courseName: info.nm || '현재 홀',
          holeIdx: Math.max(0, Number(info.hole) || 0),
          hole: info.raw
        }, '*');
      } catch (_) {}
    };

    window.addEventListener('message', (ev) => {
      if (ev && ev.data && ev.data.type === 'GOLF_EDITOR_READY') sendLiveHoleToFrame();
    });

    btn.onclick = () => {
      const info = (typeof window.__getCurrentGolfHole === 'function') ? window.__getCurrentGolfHole() : null;
      const qs = new URLSearchParams({ v: '1222v6', embed: '1', live: '1', hole: String(Math.max(0, Number(info?.hole) || 0)) });
      if (info?.key) qs.set('course', info.key);
      else if (info?.nm) qs.set('course', info.nm);
      frame.onload = () => {
        sendLiveHoleToFrame();
        setTimeout(sendLiveHoleToFrame, 250);
      };
      frame.src = `https://golf-score-1905.web.app/golf-editor?${qs.toString()}`;
      modal.hidden = false;
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { if (list.length) attachToUI(); attachInGameEditor(); });
  } else {
    if (list.length) attachToUI();
    attachInGameEditor();
  }
})();
