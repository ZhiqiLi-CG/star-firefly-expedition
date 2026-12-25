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
    if (!text) throw new Error(LL('内容为空', 'There is nothing to import'));
    let json = text;
    let o;
    try { if (text[0] !== '{') json = fromB64(text); o = JSON.parse(json); } catch (e) { throw new Error(LL('这段文字不是完整的存档，请重新复制整段再粘贴', 'This is not a complete save. Copy the whole text and paste it again')); }
    if (!o || typeof o !== 'object' || o.v !== 1) throw new Error(LL('存档版本不符', 'The save version does not match'));
    if (!Array.isArray(o.team) || !Array.isArray(o.box)) throw new Error(LL('缺少队伍数据', 'Team data is missing'));
    if (typeof o.coins !== 'number' || typeof o.name !== 'string') throw new Error(LL('缺少基本字段', 'Basic data is missing'));
    for (const k of ['bag', 'seen', 'caught', 'flags']) {
      if (o[k] != null && (typeof o[k] !== 'object' || Array.isArray(o[k]))) throw new Error(LL('字段 ' + k + ' 格式错误', 'Field ' + k + ' is malformed'));
    }
    for (const m of o.team.concat(o.box)) {
      if (!m || !G.SPECIES[m.sp] || !Array.isArray(m.moves)) throw new Error(LL('存在无效的星灵数据', 'The save contains invalid Lumen data'));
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
      [LL('战斗胜利', 'Battles won'), st.wins || 0], [LL('收容次数', 'Lumens befriended'), st.caught || 0], [LL('行走步数', 'Steps walked'), st.steps || 0],
      [LL('遇见星灵', 'Lumens met'), seen + ' / ' + total], [LL('已收容种类', 'Species befriended'), caught + ' / ' + total],
      [LL('击败首领（含外环）', 'Bosses defeated (with Outer Ring)'), bosses + ' / ' + homes.length],
      [LL('试炼之塔最高', 'Trial Tower best'), LL((S.tower && S.tower.best || 0) + ' 层', 'Floor ' + (S.tower && S.tower.best || 0))], [LL('星币', 'Star Coins'), S.coins],
    ];
    return el('div', { class: 'settings-stat' }, rows.map((r) => el('div', {}, [r[0] + LL('：', ': '), el('b', { class: 'num', text: String(r[1]) })])));
  }

  function open() {
    injectStyle();
    const S = G.S;

    // sound
    const soundBtn = el('button', { class: 'btn small', id: 'settings-sound' });
    const syncSound = () => { soundBtn.textContent = G.S.sound ? LL('音乐音效：开', 'Music & Sound: On') : LL('音乐音效：关', 'Music & Sound: Off'); };
    soundBtn.onclick = () => { G.audio.toggle(); syncSound(); G.hud.refresh && G.hud.refresh(); };
    syncSound();

    // save
    const saveBtn = el('button', { class: 'btn small primary', text: LL('手动存档', 'Save Now') });
    saveBtn.onclick = () => {
      if (G.save()) G.ui.toast(LL('已存档', 'Saved'));
      else G.ui.toast(LL('存档失败：浏览器存储不可用（可能是隐私模式）。请用下面的“存档导出”自行备份。', 'Saving failed: browser storage is unavailable (perhaps private browsing). Please use "Export Save" below to keep a backup.'), 4000);
    };

    // rename
    const nameIn = el('input', { class: 'settings-in', id: 'settings-name', type: 'text', maxlength: LL('8', '12'), value: S.name });
    const nameBtn = el('button', { class: 'btn small', text: LL('确定', 'OK') });
    const keepName = () => { const v = Array.from(nameIn.value.trim()).slice(0, LL(8, 12)).join(''); if (v && v !== G.S.name) nameBtn.onclick(); }; // typed, then closed without 确定
    nameBtn.onclick = () => {
      const v = Array.from(nameIn.value.trim()).slice(0, LL(8, 12)).join('');
      if (!v) { G.ui.toast(LL('名字不能为空', 'The name cannot be empty')); return; }
      G.S.name = v; nameIn.value = v; G.save(); G.ui.toast(LL('巡航员改名为「' + v + '」', 'Your Wayfarer is now called ' + v));
    };

    // export
    const exTa = el('textarea', { class: 'settings-ta', id: 'settings-export', readonly: 'readonly' });
    const exGen = el('button', { class: 'btn small', text: LL('生成存档文本', 'Create Save Text') });
    const exCopy = el('button', { class: 'btn small primary', text: LL('复制', 'Copy') });
    exGen.onclick = () => { try { exTa.value = toB64(JSON.stringify(G.S)); } catch (e) { G.ui.toast(LL('生成失败', 'Could not create the text')); } };
    exCopy.onclick = () => {
      if (!exTa.value) exGen.onclick();
      exTa.focus(); exTa.select();
      let p;
      try { p = navigator.clipboard && navigator.clipboard.writeText(exTa.value); } catch (e) { p = null; }
      if (p && p.then) p.then(() => G.ui.toast(LL('已复制到剪贴板', 'Copied to clipboard')), () => G.ui.toast(LL('无法自动复制，文本已选中，请按 Ctrl+C 手动复制', 'Could not copy automatically. The text is selected: press Ctrl+C to copy it'), 3500));
      else G.ui.toast(LL('无法自动复制，文本已选中，请按 Ctrl+C 手动复制', 'Could not copy automatically. The text is selected: press Ctrl+C to copy it'), 3500);
    };

    // import
    const imTa = el('textarea', { class: 'settings-ta', id: 'settings-import', placeholder: LL('在此粘贴存档文本……', 'Paste your save text here…') });
    const imBtn = el('button', { class: 'btn small primary', text: LL('导入存档', 'Import Save') });
    imBtn.onclick = () => {
      let parsed;
      try { parsed = parseSave(imTa.value); } catch (e) { G.ui.toast(LL('导入失败：' + (e.message || '存档无效'), 'Import failed: ' + (e.message || 'invalid save')), 3500); return; }
      G.ui.confirm(LL('导入后将覆盖当前进度（队伍 ' + parsed.team.length + ' 只，星币 ' + parsed.coins + '）。确定导入吗？', 'Importing will replace your current progress (new team: ' + parsed.team.length + ', Star Coins: ' + parsed.coins + '). Import this save?'), () => {
        G.S = Object.assign(G.newState(), parsed);
        G.save();
        G.ui.clear();
        G.hud.refresh && G.hud.refresh();
        G.go('ship', { room: 'bridge' });
        G.ui.toast(LL('存档已导入', 'Save imported'));
      });
    };

    // restart
    const resetBtn = el('button', { class: 'btn small danger', text: LL('重新开始', 'Start Over') });
    resetBtn.onclick = () => {
      G.ui.confirm(LL('真的要重新开始吗？当前的全部进度（星灵、道具、任务）都会被清除，且无法恢复！', 'Really start over? All your progress (Lumens, items, quests) will be erased, and it cannot be recovered!'), () => {
        G.ui.confirm(LL('最后确认：清除存档并回到标题画面？', 'Last check: erase the save and return to the title screen?'), () => {
          const snd = G.S.sound; G.resetSave(); G.S.sound = snd; G.ui.clear(); G.go('title');
        });
      });
    };

    const sec = (title, kids) => el('div', { class: 'settings-sec' }, [el('h4', { text: title })].concat(kids));
    const body = el('div', { class: 'scroll', style: 'max-height:470px' }, [
      sec(LL('声音', 'Sound'), [soundBtn]),
      sec('语言 / Language', [el('div', { class: 'row', style: 'gap:8px' }, ['zh', 'en'].map((l) => {
        const b = el('button', { class: 'btn small' + (window.SF_LANG === l ? ' primary' : ''), text: l === 'zh' ? '中文' : 'English' });
        b.onclick = () => { if (window.SF_LANG !== l) { G.save(); window.SF_setLang(l); } };
        return b;
      }))]),
      sec(LL('存档', 'Save'), [el('div', { class: 'row', style: 'gap:8px' }, [saveBtn])]),
      sec(LL('巡航员改名（最多 8 字）', 'Rename Wayfarer (up to 12 characters)'), [el('div', { class: 'row', style: 'gap:8px' }, [nameIn, nameBtn])]),
      sec(LL('存档导出', 'Export Save'), [exTa, el('div', { class: 'row', style: 'gap:8px;margin-top:6px' }, [exGen, exCopy])]),
      sec(LL('存档导入', 'Import Save'), [imTa, el('div', { class: 'row', style: 'margin-top:6px' }, [imBtn])]),
      sec(LL('旅程统计', 'Journey Stats'), [statsBlock()]),
      sec(LL('重新开始', 'Start Over'), [el('div', { class: 'muted', style: 'margin-bottom:6px;font-size:13px', text: LL('清除全部进度，从头开始新的旅程。', 'Erase all progress and begin a new journey from the start.') }), resetBtn]),
      sec(LL('关于', 'About'), [el('div', { class: 'muted', style: 'font-size:13px;line-height:1.6', text: LL('《星萤远征》是一款原创游戏：所有画面均由程序实时绘制，音乐与音效均由 WebAudio 合成。感谢你和萤火号一起出发！', 'Star Firefly Expedition is an original game. Every picture is drawn live by code, and all music and sound are synthesized with WebAudio. Thank you for setting off with the Firefly!') })]),
    ]);

    G.ui.modal({ title: LL('设置', 'Settings'), body, wide: true, onClose: keepName, buttons: [{ label: LL('关闭', 'Close'), onClick: (close) => close() }] });
  }

  G.addExtra({ id: 'settings', label: LL('设置', 'Settings'), open });
})();
