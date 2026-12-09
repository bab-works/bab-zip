// Data for the consent-only Heart handoff. Only supported fields from the signed-in account.
const listFields = {
  book: ['title','author','year','month','date','status','stars','review','memo','image','quotes'],
  buy: ['title','author','done','memo','image'],
  wish: ['title','author','kind','memo','image'],
  escape: ['theme','date','shop','area','result','people','hints','left','cost','rating','with','review','genre','image'],
  board: ['name','date','kind','place','with','review','rating','genre','image'],
  movie: ['title','director','date','place','rating','with','review','mtype','genre','image'],
  play: ['title','kind','date','place','cast','rating','with','review','image'],
  escapeWant: ['theme','shop','area','memo','genre','image'],
  boardWant: ['name','memo','genre','image'],
  movieWant: ['title','memo','mtype','genre','image'],
  playWant: ['title','kind','memo','image'],
};

export function heartHobbiesFile(lists) {
  if (!lists || typeof lists !== 'object' || Array.isArray(lists)) return null;
  const own = {};
  for (const [name,fields] of Object.entries(listFields)) {
    if (!Array.isArray(lists[name])) continue;
    own[name] = lists[name].filter(item => item && typeof item === 'object' &&
      typeof item.id === 'string' && !item.id.startsWith('s:') && !item.shared)
      .map(item => {
        const row = { id:item.id };
        for (const k of fields) {
          const v = item[k];
          if (['string','number','boolean'].includes(typeof v)) row[k] = v;
        }
        return row;
      });
  }
  if (!Object.keys(own).length) return null;
  return { format:'heart-hobbies',version:1,lists:own };
}

export function heartHandoffPayload(lists) {
  const file = heartHobbiesFile(lists);
  if (!file) return { code: 'unavailable' };
  const count = Object.values(file.lists).reduce((total, list) => total + list.length, 0);
  if (!count) return { code: 'empty' };
  if (count > 2000 || new TextEncoder().encode(JSON.stringify(file)).byteLength > 2 * 1024 * 1024 - 256) {
    return { code: 'too_large' };
  }
  return { file };
}
