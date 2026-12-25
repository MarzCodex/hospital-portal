/* Turns a <select> into a type-to-search dropdown. The <select> stays the source of truth. */
function makeSearchable(select) {
    const wrap = document.createElement('span');
    const input = document.createElement('input');
    const list = document.createElement('div');
    let active = 0;
    wrap.style.cssText = 'position:relative;display:inline-block;min-width:220px';
    input.type = 'text';
    input.className = 'searchable-input';
    input.autocomplete = 'off';
    input.setAttribute('aria-label', select.options[0]?.text || 'Search options');
    input.style.cssText = 'width:100%';
    list.style.cssText = 'display:none;position:absolute;top:100%;left:0;right:0;max-height:260px;overflow-y:auto;background:#fff;color:#222;border:1px solid #ccc;z-index:50;text-align:left';
    select.before(wrap);
    wrap.append(input, list, select);
    select.style.display = 'none';

    const sync = () => { input.value = select.options[select.selectedIndex]?.text || ''; };
    const close = () => { list.style.display = 'none'; sync(); };
    const highlight = () => [...list.children].forEach((el, i) => {
        el.style.background = i === active ? '#e8f0fe' : '';
        if (i === active) el.scrollIntoView({ block: 'nearest' });
    });
    const choose = value => {
        select.value = value;
        close();
        select.dispatchEvent(new Event('change'));
    };
    const show = term => {
        const matches = [...select.options].filter(o => o.text.toLowerCase().includes(term.trim().toLowerCase()));
        list.replaceChildren(...matches.map(o => {
            const item = document.createElement('div');
            item.textContent = o.text;
            item.dataset.value = o.value;
            item.style.cssText = 'padding:8px 10px;cursor:pointer';
            item.addEventListener('mousedown', e => { e.preventDefault(); choose(o.value); });
            return item;
        }));
        if (!matches.length) list.textContent = 'No matches';
        list.style.display = 'block';
        active = 0;
        highlight();
    };
    const open = () => { input.value = ''; input.placeholder = 'Type to search...'; show(''); };

    input.addEventListener('focus', open);
    input.addEventListener('click', () => { if (list.style.display === 'none') open(); });
    input.addEventListener('input', () => show(input.value));
    input.addEventListener('blur', close);
    input.addEventListener('keydown', e => {
        const count = list.children.length;
        if (e.key === 'Escape') close();
        else if (e.key === 'Enter' && list.children[active]) { e.preventDefault(); choose(list.children[active].dataset.value); }
        else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && count) {
            e.preventDefault();
            active = (active + (e.key === 'ArrowDown' ? 1 : -1) + count) % count;
            highlight();
        }
    });
    select.refresh = sync;
    select.wrapper = wrap;
    sync();
}