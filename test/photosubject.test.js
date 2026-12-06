import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { pickPhotoSubject, PHOTO_RANGE } from '../src/game/photo.js';
import { readSource } from './helpers/readsrc.js';

// The phone's chase camera rides 4.5 m behind the cat (camzoom.js ZOOM_STEPS[1]), looking along -z here.
const cat = new THREE.Vector3(0, 0, 0);
const cam = new THREE.Vector3(0, 2.2, 4.5);
const fwd = new THREE.Vector3(0, 0, -1);
const at = (x, z, key = 'k') => ({ key, label: key, pos: new THREE.Vector3(x, 0, z) });

describe('the photo subject', () => {
  it('a cat in the middle of the view 7.8 m ahead counts (it was 12.3 m from the camera)', () => {
    expect(pickPhotoSubject([at(0, -7.8, 'cat')], cam, cat, fwd)?.key).toBe('cat');
  });
  it('a subject just inside the range from the cat counts; one just outside does not', () => {
    expect(pickPhotoSubject([at(0, -(PHOTO_RANGE - 0.5))], cam, cat, fwd)).not.toBeNull();
    expect(pickPhotoSubject([at(0, -(PHOTO_RANGE + 0.5))], cam, cat, fwd)).toBeNull();
  });
  it('nothing near, or only something behind or off to the side, is scenery', () => {
    expect(pickPhotoSubject([], cam, cat, fwd)).toBeNull();
    expect(pickPhotoSubject([at(0, 6), at(8, -1)], cam, cat, fwd)).toBeNull();
  });
  it('the one nearest the middle wins', () => {
    expect(pickPhotoSubject([at(3, -6, 'side'), at(0.2, -6, 'mid')], cam, cat, fwd)?.key).toBe('mid');
  });
  it('the live check reads the range from the cat and the direction from the camera', () => {
    const src = readSource('src/game/photo.js');
    expect(src).toMatch(/return pickPhotoSubject\(candidates, camera\.position, player\.position, player\.forward\(\)\)/);
  });
});
