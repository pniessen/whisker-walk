const pid = Number(process.argv[2]), end = Date.now() + 585000;
const alive = () => { try { process.kill(pid, 0); return true; } catch { return false; } };
while (alive() && Date.now() < end) await new Promise((r) => setTimeout(r, 5000));
console.log(alive() ? 'still running' : 'finished');
