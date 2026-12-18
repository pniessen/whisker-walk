// PLACE JOBS: the finish scene's chunk (places/registry.js imports it beside a place's recipes): hands its code to the core's forwarders (shared.js).
import { stayWith, shotView } from './staylive.js';
import { reunion, cuddle } from './cuddlelive.js';
import { useScene } from './shared.js';
useScene({ stayWith, shotView, reunion, cuddle });
