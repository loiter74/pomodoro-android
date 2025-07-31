// src/audioUtils/index.js
import { Platform } from 'react-native';

let audioUtils;
if (Platform.OS === 'web') {
    audioUtils = require('./web');
} else {
    audioUtils = require('./native');
}

export const playBeep = audioUtils.playBeep;
export const SOUND_PRESETS = audioUtils.SOUND_PRESETS;
