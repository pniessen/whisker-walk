// PLACE JOBS: the finish scene's chunk (places/registry.js imports it beside a place's recipes): hands its code to stay.js and cuddle.js.
import { stayWith, shotView } from './staylive.js';
import { reunion, cuddle } from './cuddlelive.js';
import { useStay } from './stay.js';
import { useCuddle } from './cuddle.js';
useStay({ stayWith, shotView });
useCuddle({ reunion, cuddle });
