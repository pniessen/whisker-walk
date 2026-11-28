// Touch for the soak: turns the page bot's stick and tap messages into CDP Input.dispatchTouchEvent calls.
// Chrome wants touchStart/touchMove to list every active finger, and touchEnd with an empty list (it lifts
// them all). So when one finger lifts while another is down, the other is put down again at once.
export function createTouchState() { return { active: new Map() }; }

const points = (st) => [...st.active].map(([id, p]) => ({ id, x: p.x, y: p.y }));

// msg: { type: 'start'|'move'|'end', id, x, y } -> a list of Input.dispatchTouchEvent parameter objects
export function touchCommands(st, msg) {
  const { type, id, x, y } = msg;
  if (type === 'start') { st.active.set(id, { x, y }); return [{ type: 'touchStart', touchPoints: points(st) }]; }
  if (type === 'move') {
    if (!st.active.has(id)) return [];
    st.active.set(id, { x, y });
    return [{ type: 'touchMove', touchPoints: points(st) }];
  }
  if (type === 'end') {
    if (!st.active.has(id)) return [];
    st.active.delete(id);
    const out = [{ type: 'touchEnd', touchPoints: [] }];
    if (st.active.size) out.push({ type: 'touchStart', touchPoints: points(st) });
    return out;
  }
  return [];
}
