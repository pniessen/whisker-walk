// The simpler phone screen's sheet (docs/phone-hud-proposal.md): a JS stub so the build emits the stylesheet with a real chunk. Loaded by game/walkstart.js on a phone only.
import './phonehud.css';
export const PHONE_SHEET = 'phonehud'; // (read by the caller, so the build keeps this chunk and its stylesheet)
