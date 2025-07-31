// src/audioUtils/native.js
import { Audio } from 'expo-av';

const SOUND_FILES = {
    gentle: require('../../assets/sounds/beep.mp3'),
    finish: require('../../assets/sounds/big_level_up.mp3'),
    // 你可以根据需要添加更多音效
};

export const playBeep = async (preset = 'gentle') => {
    const soundAsset = SOUND_FILES[preset] || SOUND_FILES.gentle;
    const { sound } = await Audio.Sound.createAsync(soundAsset);
    await sound.playAsync();
    sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
            sound.unloadAsync();
        }
    });
};

export const SOUND_PRESETS = {
    gentle: 'gentle',
    finish: 'finish'
};
