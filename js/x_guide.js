// 星萤远征 extra: 巡航员手册 (guide). Read-only reference built live from G data.
(function () {
  const ID = 'guide';
  // texts follow js/battle.js exactly (names from G.Battle.STATUS when available)
  const STATUS_INFO = [
    { id: 'burn', name: '灼伤', icon: '🔥', desc: '每回合结束时损失最大体力的 1/16；自己的物理招式伤害减半。焰系星灵不会被灼伤。' },
    { id: 'poison', name: '中毒', icon: '☠', desc: '每回合结束时损失最大体力的 1/8。' },
    { id: 'para', name: '麻痹', icon: '⚡', desc: '速度减半；每次轮到它行动时有 25% 的几率动弹不得。雷系星灵不会被麻痹。' },
    { id: 'sleep', name: '睡眠', icon: '💤', desc: '睡着后接下来 1–3 次轮到它时无法行动，随后醒来并在当回合正常出招；换下场再登场会重新计算。' },
  ];
  const stName = (s) => (G.Battle && G.Battle.STATUS && G.Battle.STATUS[s.id] ? G.Battle.STATUS[s.id].name : s.name);
  const STAT_NAMES = [['atk', '攻击'], ['def', '防御'], ['spa', '特攻'], ['spd', '特防'], ['spe', '速度'], ['acc', '命中']];
  const KIND_NAME = { ball: '胶囊', heal: '回复', cure: '净化', revive: '复活', pp: '补给', ore: '矿物', nature: '性格', ev: '学习力', evreset: '学习力', key: '特殊' };

  function injectStyle() {
    if (document.getElementById('guide-style')) return;
    const st = document.createElement('style');
    st.id = 'guide-style';
    st.textContent = [
      '.guide-wrap{min-width:640px}',
      '.guide-body{margin-top:10px;max-height:400px;overflow-y:auto;padding-right:6px}',
      '.guide-step{display:flex;gap:10px;align-items:flex-start;margin:8px 0;padding:8px 10px;background:rgba(255,255,255,.05);border-radius:10px}',
      '.guide-step .guide-n{flex:none;width:28px;height:28px;border-radius:50%;background:#f2d84a;color:#12203a;font-weight:bold;display:flex;align-items:center;justify-content:center}',
      '.guide-step b{color:#f2d84a}',
      '.guide-matrix{border-collapse:collapse;margin:8px auto}',
      '.guide-matrix th,.guide-matrix td{width:52px;height:34px;text-align:center;border:1px solid rgba(255,255,255,.12)}',
      '.guide-matrix td.g2{background:rgba(242,216,74,.28);color:#fff3a0;font-weight:bold}',
      '.guide-matrix td.gh{color:rgba(255,255,255,.4)}',
      '.guide-calc{margin-top:10px;padding:10px;border:1px dashed rgba(255,255,255,.25);border-radius:10px}',
      '.guide-calc .btn{margin:2px}',
      '.guide-result{font-size:20px;margin-top:6px;color:#f2d84a}',
      '.guide-tbl{width:100%;border-collapse:collapse}',
      '.guide-tbl th,.guide-tbl td{padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.1);text-align:left;vertical-align:top}',
      '.guide-h{margin:12px 0 4px;color:#f2d84a;font-size:16px}',
      '.guide-planet{margin:8px 0}',
    ].join('');
    document.head.appendChild(st);
  }

  const E = (tag, attrs, kids) => G.ui.el(tag, attrs, kids);
  const els = () => Object.keys(G.ELS);
  const fmtMult = (m) => (m === 2 ? '2×' : m === 4 ? '4×' : m === 0.5 ? '½' : m === 0.25 ? '¼' : m === 1 ? '1×' : m + '×');

  // ---------- tab 1 ----------
  function tabStart() {
    const steps = [
      ['飞船', '你的基地是萤火号：舰桥有星图控制台，医疗舱可一键修复全队，研究室管理仓库与图鉴，商店买卖道具，机库通往试炼之塔。'],
      ['星图', '在舰桥打开星图，选择已解锁的星球后点「出发」。第一颗星球是 ' + planetName(0) + '，其余星球需要击败上一颗星球的守护者才能解锁。'],
      ['探索', '点击地面行走；野生星灵会在场景中游荡，走近点击即可开战。沿途的矿石可以拾取并在商店出售，传送门通往下一个区域或返回飞船。'],
      ['战斗', '回合制对战：选择技能、换星灵、用背包道具或逃跑。利用属性克制（见「属性克制」页）可造成双倍伤害，与自身属性相同的招式还有本系加成。'],
      ['收容', '对野生星灵削弱体力、施加异常状态后投出 萤光胶囊 即可收容（见「异常与能力」页的计算器）。守护者无法被收容。'],
      ['修复', '体力和技能次数耗尽时，使用喷雾 / 凝胶，或直接回飞船医疗舱；全队倒下会被传回飞船自动修复。'],
      ['进化', '星灵战斗获得经验、升级并学会新技能；达到特定等级后会自动进化，外形与能力大幅提升。'],
      ['守护者', '每颗星球最深处的区域有一位守护者。击败它后，下一颗星球的航线才会开启。'],
    ];
    const box = E('div', {});
    steps.forEach((s, i) => box.appendChild(E('div', { class: 'guide-step' }, [
      E('div', { class: 'guide-n', text: String(i + 1) }),
      E('div', {}, [E('b', { text: s[0] + '：' }), s[1]]),
    ])));
    return box;
  }
  function planetName(i) { const p = G.PLANETS[G.PLANET_ORDER[i]]; return p ? p.name : '?'; }

  // ---------- tab 2 ----------
  function tabTypes() {
    const box = E('div', {});
    const all = els();
    const tbl = E('table', { class: 'guide-matrix' });
    const head = E('tr', {}, [E('th', { text: '攻 ＼ 防' })]);
    all.forEach((d) => head.appendChild(E('th', {}, [G.ui.elChip(d)])));
    tbl.appendChild(head);
    all.forEach((a) => {
      const tr = E('tr', {}, [E('th', {}, [G.ui.elChip(a)])]);
      all.forEach((d) => {
        const m = G.typeMult(a, [d]);
        tr.appendChild(E('td', { class: m > 1 ? 'g2' : m < 1 ? 'gh' : '', text: m === 1 ? '' : fmtMult(m) }));
      });
      tbl.appendChild(tr);
    });
    box.appendChild(E('div', { class: 'muted', text: '行 = 攻击属性，列 = 防守属性。2× 效果拔群，½ 效果不佳，空白为普通。双属性防守者的倍率会相乘。' }));
    box.appendChild(tbl);

    // calculator
    let atk = all[0];
    const defs = [];
    const result = E('div', { class: 'guide-result' });
    const atkRow = E('div', { class: 'row' });
    const defRow = E('div', { class: 'row' });
    const refresh = () => {
      atkRow.innerHTML = ''; defRow.innerHTML = '';
      all.forEach((e) => {
        const b = E('button', { class: 'btn small' + (atk === e ? ' primary' : ''), text: G.ELS[e].name, onclick: () => { atk = e; refresh(); } });
        atkRow.appendChild(b);
        const on = defs.includes(e);
        defRow.appendChild(E('button', {
          class: 'btn small' + (on ? ' primary' : ''), text: G.ELS[e].name,
          onclick: () => {
            const i = defs.indexOf(e);
            if (i >= 0) defs.splice(i, 1); else { if (defs.length >= 2) defs.shift(); defs.push(e); }
            refresh();
          },
        }));
      });
      const m = G.typeMult(atk, defs);
      const label = m > 1 ? '效果拔群！' : m < 1 ? '效果不佳…' : '效果普通';
      result.textContent = G.ELS[atk].name + ' 系攻击 → ' + (defs.length ? defs.map((d) => G.ELS[d].name).join('+') : '(未选防守)') + ' ：' + fmtMult(m) + '  ' + label;
    };
    refresh();
    box.appendChild(E('div', { class: 'guide-calc' }, [
      E('div', { class: 'guide-h', text: '克制计算器' }),
      E('div', { class: 'muted', text: '选择攻击属性' }), atkRow,
      E('div', { class: 'muted', text: '防守属性(可选两个)' }), defRow,
      result,
    ]));
    return box;
  }

  // ---------- tab 3 ----------
  function tabStatus() {
    const box = E('div', {});
    box.appendChild(E('div', { class: 'guide-h', text: '异常状态' }));
    const t = E('table', { class: 'guide-tbl' });
    STATUS_INFO.forEach((s) => t.appendChild(E('tr', {}, [E('td', { text: s.icon + ' ' + stName(s) }), E('td', { text: s.desc })])));
    box.appendChild(t);
    box.appendChild(E('div', { class: 'muted', text: '每只星灵同时只会有一种异常状态，已有异常时不会再中新的。异常状态在战斗结束后依然保留（倒下时清除），可用净化剂或回萤火号医疗舱治疗。' }));

    box.appendChild(E('div', { class: 'guide-h', text: '能力等级' }));
    box.appendChild(E('div', { text: '部分技能和特性可以提升或降低 ' + STAT_NAMES.map((s) => s[1]).join('、') + '。等级范围 −6 ~ +6，换下场后全部归零。倍率如下：' }));
    const sm = (G.Battle && G.Battle.stageMult) || ((n) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n)));
    const am = (G.Battle && G.Battle.accMult) || ((n) => (n >= 0 ? (3 + n) / 3 : 3 / (3 - n)));
    const fx2 = (v) => '×' + (Math.round(v * 100) / 100);
    const stages = [-6, -4, -2, -1, 0, 1, 2, 4, 6];
    box.appendChild(E('table', { class: 'guide-tbl' }, [
      E('tr', {}, [E('th', { text: '等级' })].concat(stages.map((n) => E('th', { text: (n > 0 ? '+' : '') + n })))),
      E('tr', {}, [E('td', { style: 'white-space:nowrap', text: '攻/防/特攻/特防/速度' })].concat(stages.map((n) => E('td', { class: 'num', text: fx2(sm(n)) })))),
      E('tr', {}, [E('td', { text: '命中' })].concat(stages.map((n) => E('td', { class: 'num', text: fx2(am(n)) })))),
    ]));

    box.appendChild(E('div', { class: 'guide-h', text: '战斗规则' }));
    const hpMult = (G.Battle && G.Battle.BOSS_HP_MULT) || 1.6;
    const rules = [
      '出手顺序：先比先制度（换星灵、使用道具、逃跑总是最先结算），相同时速度高者先动，速度相同则随机。',
      '伤害 =（(2×等级÷5+2)×威力×攻击÷防御÷50+2）× 本系加成 1.5 × 属性倍率 × 会心 1.5 × 随机 0.85~1。物理招式用攻击对防御，特殊招式用特攻对特防。',
      '会心一击：普通招式 1/16，「容易击中要害」的招式 1/4；会心时无视自己被降低的攻击等级和对手提高的防御等级。',
      '畏缩只在先出手时有效。技能次数全部用完时会使用「拼命挣扎」（威力 50、无属性、必中，自己损失最大体力的 1/4）。',
      '逃跑：自己速度不低于对手时必定成功；否则成功率 =（自身速度×128÷对手速度 + 30×已尝试次数）÷256。',
      '首领战中，守护者的体力是平时的 ' + hpMult + ' 倍，并带有一条专属的首领机制（见下方）。',
    ];
    rules.forEach((r) => box.appendChild(E('div', { style: 'margin:3px 0', text: '· ' + r })));

    box.appendChild(E('div', { class: 'guide-h', text: '收容小贴士' }));
    box.appendChild(E('div', { text: '① 压低对方体力，剩得越少越容易收容；② 让对方陷入灼伤/中毒/麻痹/睡眠，成功率 ×1.5；③ 使用更好的胶囊；④ 稀有星灵与守护者的基础收容率更低。' }));

    // calculator
    const seen = Object.keys(G.SPECIES).filter((id) => G.S.seen && G.S.seen[id]);
    const calc = E('div', { class: 'guide-calc' }, [E('div', { class: 'guide-h', text: '收容率计算器' })]);
    if (!seen.length) {
      calc.appendChild(E('div', { class: 'muted', text: '还没有遇见过任何星灵，先去探索吧！' }));
      box.appendChild(calc);
      appendAbilities(box);
      return box;
    }
    const balls = Object.keys(G.ITEMS).filter((k) => G.ITEMS[k].kind === 'ball');
    const spSel = E('select', { id: 'guide-sp' }, seen.map((id) => E('option', { value: id, text: G.SPECIES[id].name })));
    const ballSel = E('select', { id: 'guide-ball' }, balls.map((id) => E('option', { value: id, text: G.ITEMS[id].name + ' ×' + G.ITEMS[id].mult })));
    const slider = E('input', { type: 'range', id: 'guide-hp', min: '1', max: '100', value: '100' });
    const hpTxt = E('span', { class: 'num', text: '100%' });
    const stSel = E('select', { id: 'guide-st' }, [E('option', { value: '', text: '无异常' })].concat(STATUS_INFO.map((s) => E('option', { value: s.id, text: s.name }))));
    const res = E('div', { class: 'guide-result' });
    const upd = () => {
      const sp = spSel.value, lv = 30;
      const tmp = { sp, lv, iv: 0, status: stSel.value || null };
      const max = G.statsOf(tmp).hp;
      const pct = Number(slider.value);
      tmp.hp = Math.max(1, Math.round((max * pct) / 100));
      hpTxt.textContent = pct + '%';
      const p = G.catchChance(tmp, G.ITEMS[ballSel.value].mult);
      res.textContent = '基础收容率 ' + G.SPECIES[sp].rate + ' → 成功率约 ' + (p * 100).toFixed(1) + '%';
    };
    [spSel, ballSel, stSel].forEach((s) => s.addEventListener('change', upd));
    slider.addEventListener('input', upd);
    calc.appendChild(E('div', { class: 'row' }, ['星灵 ', spSel, ' 胶囊 ', ballSel, ' 异常 ', stSel]));
    calc.appendChild(E('div', { class: 'row' }, ['剩余体力 ', slider, hpTxt]));
    calc.appendChild(res);
    box.appendChild(calc);
    upd();
    appendAbilities(box);
    return box;
  }

  // 特性 list + 首领机制 (a guardian's rule text stays hidden until that guardian has been seen)
  function appendAbilities(box) {
    box.appendChild(E('div', { class: 'guide-h', text: '特性' }));
    const AB = G.ABILITIES, MAP = G.SPECIES_ABILITY || {};
    if (!AB) { box.appendChild(E('div', { class: 'muted', text: '特性数据尚未加载。' })); return; }
    box.appendChild(E('div', { class: 'muted', text: '每只星灵都有一个特性，同一进化线通常相同。特性发动时战斗中会提示「【特性名】发动了！」。' }));
    const seen = (id) => !!(G.S.seen && G.S.seen[id]) || !!(G.S.caught && G.S.caught[id]);
    const t = E('table', { class: 'guide-tbl' }, [E('tr', {}, ['特性', '效果', '已发现的拥有者'].map((x) => E('th', { text: x })))]);
    Object.keys(AB).forEach((id) => {
      const owners = Object.keys(MAP).filter((sp) => MAP[sp] === id && G.SPECIES[sp]);
      const known = owners.filter(seen).map((sp) => G.SPECIES[sp].name);
      t.appendChild(E('tr', {}, [
        E('td', { style: 'white-space:nowrap;color:#f2d84a', text: AB[id].name }),
        E('td', { text: AB[id].desc }),
        E('td', { class: known.length ? '' : 'muted', text: known.length ? known.join('、') : '？？？' }),
      ]));
    });
    box.appendChild(t);

    box.appendChild(E('div', { class: 'guide-h', text: '首领机制' }));
    const R = G.BOSS_RULES;
    if (!R) { box.appendChild(E('div', { class: 'muted', text: '首领机制数据尚未加载。' })); return; }
    const hpMult = (G.Battle && G.Battle.BOSS_HP_MULT) || 1.6;
    box.appendChild(E('div', { class: 'muted', text: '只在星球首领战中生效：开战时会宣告，战斗界面里首领名牌下的橙色标记可以查看说明。首领战中守护者体力 ×' + hpMult + '。遇见守护者后才会记录它的机制。' }));
    const rt = E('table', { class: 'guide-tbl' });
    G.allPlanets().forEach((pid) => {
      const p = G.PLANETS[pid];
      const area = p && (p.areas || []).find((a) => a.boss);
      const sp = area ? area.boss.sp : p ? p.el + '_4x' : null;
      const r = sp && R[sp];
      if (!r) return;
      const known = seen(sp);
      rt.appendChild(E('tr', {}, [
        E('td', { style: 'white-space:nowrap', text: p.name + ' · ' + (known && G.SPECIES[sp] ? G.SPECIES[sp].name : '？？？') }),
        known
          ? E('td', {}, [E('b', { style: 'color:#ffb347', text: '【' + r.name + '】' }), r.desc])
          : E('td', { class: 'muted', text: '尚未遇见这位守护者。' }),
      ]));
    });
    box.appendChild(rt);
  }

  // ---------- tab 4 ----------
  function tabPlanets() {
    const box = E('div', {});
    G.allPlanets().forEach((pid) => {
      const p = G.PLANETS[pid];
      const ids = new Set();
      (p.areas || []).forEach((a) => (a.spawns || []).forEach((s) => ids.add(s.sp)));
      const bossArea = (p.areas || []).find((a) => a.boss);
      const flag = bossArea ? bossArea.boss.flag : 'boss_' + pid;
      const beaten = !!(G.S.flags && G.S.flags[flag]);
      const sp = Array.from(ids).map((id) => {
        const seen = G.S.seen && G.S.seen[id];
        return E('span', { class: 'chip', style: 'margin:2px;display:inline-block', text: seen && G.SPECIES[id] ? G.SPECIES[id].name : '???' });
      });
      const bossSp = bossArea && G.SPECIES[bossArea.boss.sp];
      const bossSeen = bossArea && G.S.seen && G.S.seen[bossArea.boss.sp];
      box.appendChild(E('div', { class: 'card guide-planet' }, [
        E('div', { class: 'row' }, [
          E('b', { text: p.name }), G.ui.elChip(p.el),
          E('span', { class: 'muted', text: '等级 ' + p.lv[0] + '–' + p.lv[1] }),
          E('span', { class: 'badge', text: G.planetUnlocked(p) ? '已解锁' : '未解锁' }),
        ]),
        E('div', { class: 'muted', text: p.desc || '' }),
        E('div', { text: '区域：' + (p.areas || []).map((a) => a.name).join(' → ') }),
        E('div', {}, ['出没星灵：'].concat(sp)),
        E('div', { text: '守护者：' + (bossArea ? (bossSeen && bossSp ? bossSp.name : '???') : '无') + (bossArea ? (beaten ? '（已击败 ✔）' : '（未击败）') : '') }),
      ]));
    });
    return box;
  }

  // ---------- tab 5 ----------
  function tabItems() {
    const t = E('table', { class: 'guide-tbl' }, [E('tr', {}, ['道具', '类别', '价格/售价', '说明'].map((h) => E('th', { text: h })))]);
    Object.keys(G.ITEMS).forEach((id) => {
      const it = G.ITEMS[id];
      const price = it.price != null ? it.price + ' 币' : it.sell != null ? '售 ' + it.sell + ' 币' : '—';
      t.appendChild(E('tr', {}, [
        E('td', { text: it.name }), E('td', { text: KIND_NAME[it.kind] || it.kind }), E('td', { class: 'num', text: price }),
        E('td', { text: (it.desc || '') + (it.mult ? '（收容倍率 ×' + it.mult + '）' : '') }),
      ]));
    });
    return E('div', {}, [t]);
  }

  function open() {
    injectStyle();
    const tabs = [['新手上路', tabStart], ['属性克制', tabTypes], ['异常与能力', tabStatus], ['星球图鉴', tabPlanets], ['道具', tabItems]];
    const body = E('div', { class: 'guide-body' });
    const bar = E('div', { class: 'tabs' });
    const show = (i) => {
      Array.from(bar.children).forEach((c, j) => c.classList.toggle('on', i === j));
      body.innerHTML = '';
      try { body.appendChild(tabs[i][1]()); } catch (e) { console.error(e); body.appendChild(E('div', { class: 'muted', text: '内容加载失败。' })); }
      body.scrollTop = 0;
    };
    tabs.forEach((t, i) => bar.appendChild(E('div', { class: 'tab', text: t[0], onclick: () => show(i) })));
    G.ui.modal({ title: '巡航员手册', wide: true, body: E('div', { class: 'guide-wrap' }, [bar, body]), buttons: [{ label: '关闭', primary: true, onClick: (close) => close() }] });
    show(0);
  }

  G.addExtra({ id: ID, label: '指南', open });
})();
