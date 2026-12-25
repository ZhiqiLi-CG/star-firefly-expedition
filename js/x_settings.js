// Extra: 设置 — sound, save/export/import, rename, restart, stats, credits.
(function () {
  const el = (t, a, c) => G.ui.el(t, a, c);

  function injectStyle() {
    if (document.getElementById('settings-style')) return;
    const st = document.createElement('style');
    st.id = 'settings-style';
    st.textContent =
      '.settings-sec{margin:0 0 14px;padding:10px 12px;border:1px solid rgba(255,255,255,.12);border-radius:10px;background:rgba(255,255,255,.04)}' +
      '.settings-sec h4{margin:0 0 8px;font-size:15px;color:#ffe27a}' +
      '.settings-ta{width:100%;height:70px;box-sizing:border-box;font-size:12px;background:#0b1530;color:#dff;border:1px solid #3a5a8a;border-radius:6px;padding:6px;resize:none}' +
      '.settings-in{background:#0b1530;color:#dff;border:1px solid #3a5a8a;border-radius:6px;padding:5px 8px;font-size:14px;width:140px}' +
      '.settings-stat{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;font-size:14px}';
    document.head.appendChild(st);
  }

  // unicode-safe base64
  function toB64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function fromB64(b64) {
    const bin = atob(b64.replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function parseSave(text) {
    text = (text || '').trim();
    if (!text) throw new Error('内容为空');
    let json = text;
    let o;
    try { if (text[0] !== '{') json = fromB64(text); o = JSON.parse(json); } catch (e) { throw new Error('这段文字不是完整的存档，请重新复制整段再粘贴'); }
    if (!o || typeof o !== 'object' || o.v !== 1) throw new Error('存档版本不符');
    if (!Array.isArray(o.team) || !Array.isArray(o.box)) throw new Error('缺少队伍数据');
    if (typeof o.coins !== 'number' || typeof o.name !== 'string') throw new Error('缺少基本字段');
    for (const k of ['bag', 'seen', 'caught', 'flags']) {
      if (o[k] != null && (typeof o[k] !== 'object' || Array.isArray(o[k]))) throw new Error('字段 ' + k + ' 格式错误');
    }
    for (const m of o.team.concat(o.box)) {
      if (!m || !G.SPECIES[m.sp] || !Array.isArray(m.moves)) throw new Error('存在无效的星灵数据');
    }
    return o;
  }

  function statsBlock() {
    const S = G.S, st = S.stats || {};
    const total = Object.keys(G.SPECIES).length;
    const seen = Object.keys(S.seen || {}).length, caught = Object.keys(S.caught || {}).length;
    const homes = G.allPlanets ? G.allPlanets() : G.PLANET_ORDER; // the seven planets and the outer ring
    const bosses = homes.filter((id) => S.flags && S.flags['boss_' + id]).length;
    const rows = [
      ['战斗胜利', st.wins || 0], ['收容次数', st.caught || 0], ['行走步数', st.steps || 0],
      ['遇见星灵', seen + ' / ' + total], ['已收容种类', caught + ' / ' + total],
      ['击败首领（含外环）', bosses + ' / ' + homes.length],
      ['试炼之塔最高', (S.tower && S.tower.best || 0) + ' 层'], ['星币', S.coins],
    ];
    return el('div', { class: 'settings-stat' }, rows.map((r) => el('div', {}, [r[0] + '：', el('b', { class: 'num', text: String(r[1]) })])));
  }

  function open() {
    injectStyle();
    const S = G.S;

    // sound
    const soundBtn = el('button', { class: 'btn small', id: 'settings-sound' });
    const syncSound = () => { soundBtn.textContent = G.S.sound ? '音乐音效：开' : '音乐音效：关'; };
    soundBtn.onclick = () => { G.audio.toggle(); syncSound(); G.hud.refresh && G.hud.refresh(); };
    syncSound();

    // save
    const saveBtn = el('button', { class: 'btn small primary', text: '手动存档' });
    saveBtn.onclick = () => {
      if (G.save()) G.ui.toast('已存档');
      else G.ui.toast('存档失败：浏览器存储不可用（可能是隐私模式）。请用下面的“存档导出”自行备份。', 4000);
    };

    // rename
    const nameIn = el('input', { class: 'settings-in', id: 'settings-name', type: 'text', maxlength: '8', value: S.name });
    const nameBtn = el('button', { class: 'btn small', text: '确定' });
    const keepName = () => { const v = Array.from(nameIn.value.trim()).slice(0, 8).join(''); if (v && v !== G.S.name) nameBtn.onclick(); }; // typed, then closed without 确定
    nameBtn.onclick = () => {
      const v = Array.from(nameIn.value.trim()).slice(0, 8).join('');
      if (!v) { G.ui.toast('名字不能为空'); return; }
      G.S.name = v; nameIn.value = v; G.save(); G.ui.toast('巡航员改名为「' + v + '」');
    };

    // export
    const exTa = el('textarea', { class: 'settings-ta', id: 'settings-export', readonly: 'readonly' });
    const exGen = el('button', { class: 'btn small', text: '生成存档文本' });
    const exCopy = el('button', { class: 'btn small primary', text: '复制' });
    exGen.onclick = () => { try { exTa.value = toB64(JSON.stringify(G.S)); } catch (e) { G.ui.toast('生成失败'); } };
    exCopy.onclick = () => {
      if (!exTa.value) exGen.onclick();
      exTa.focus(); exTa.select();
      let p;
      try { p = navigator.clipboard && navigator.clipboard.writeText(exTa.value); } catch (e) { p = null; }
      if (p && p.then) p.then(() => G.ui.toast('已复制到剪贴板'), () => G.ui.toast('无法自动复制，文本已选中，请按 Ctrl+C 手动复制', 3500));
      else G.ui.toast('无法自动复制，文本已选中，请按 Ctrl+C 手动复制', 3500);
    };

    // import
    const imTa = el('textarea', { class: 'settings-ta', id: 'settings-import', placeholder: '在此粘贴存档文本……' });
    const imBtn = el('button', { class: 'btn small primary', text: '导入存档' });
    imBtn.onclick = () => {
      let parsed;
      try { parsed = parseSave(imTa.value); } catch (e) { G.ui.toast('导入失败：' + (e.message || '存档无效'), 3500); return; }
      G.ui.confirm('导入后将覆盖当前进度（队伍 ' + parsed.team.length + ' 只，星币 ' + parsed.coins + '）。确定导入吗？', () => {
        G.S = Object.assign(G.newState(), parsed);
        G.save();
        G.ui.clear();
        G.hud.refresh && G.hud.refresh();
        G.go('ship', { room: 'bridge' });
        G.ui.toast('存档已导入');
      });
    };

    // restart
    const resetBtn = el('button', { class: 'btn small danger', text: '重新开始' });
    resetBtn.onclick = () => {
      G.ui.confirm('真的要重新开始吗？当前的全部进度（星灵、道具、任务）都会被清除，且无法恢复！', () => {
        G.ui.confirm('最后确认：清除存档并回到标题画面？', () => {
          const snd = G.S.sound; G.resetSave(); G.S.sound = snd; G.ui.clear(); G.go('title');
        });
      });
    };

    const sec = (title, kids) => el('div', { class: 'settings-sec' }, [el('h4', { text: title })].concat(kids));
    const body = el('div', { class: 'scroll', style: 'max-height:470px' }, [
      sec('声音', [soundBtn]),
      sec('语言 / Language', [el('div', { class: 'row', style: 'gap:8px' }, ['zh', 'en'].map((l) => {
        const b = el('button', { class: 'btn small' + (window.SF_LANG === l ? ' primary' : ''), text: l === 'zh' ? '中文' : 'English' });
        b.onclick = () => { if (window.SF_LANG !== l) { G.save(); window.SF_setLang(l); } };
        return b;
      }))]),
      sec('存档', [el('div', { class: 'row', style: 'gap:8px' }, [saveBtn])]),
      sec('巡航员改名（最多 8 字）', [el('div', { class: 'row', style: 'gap:8px' }, [nameIn, nameBtn])]),
      sec('存档导出', [exTa, el('div', { class: 'row', style: 'gap:8px;margin-top:6px' }, [exGen, exCopy])]),
      sec('存档导入', [imTa, el('div', { class: 'row', style: 'margin-top:6px' }, [imBtn])]),
      sec('旅程统计', [statsBlock()]),
      sec('重新开始', [el('div', { class: 'muted', style: 'margin-bottom:6px;font-size:13px', text: '清除全部进度，从头开始新的旅程。' }), resetBtn]),
      sec('关于', [el('div', { class: 'muted', style: 'font-size:13px;line-height:1.6', text: '《星萤远征》是一款原创游戏：所有画面均由程序实时绘制，音乐与音效均由 WebAudio 合成。感谢你和萤火号一起出发！' })]),
    ]);

    G.ui.modal({ title: '设置', body, wide: true, onClose: keepName, buttons: [{ label: '关闭', onClick: (close) => close() }] });
  }

  G.addExtra({ id: 'settings', label: '设置', open });
})();
