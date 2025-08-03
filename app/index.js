import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Image,
  StatusBar,
  Platform
} from "react-native";
import { playBeep, SOUND_PRESETS } from "../src/audioUtils";

const STATUSBAR_HEIGHT =
    Platform.OS === "ios" ? 44 : StatusBar.currentHeight || 24;
const TOTAL_TIME = 90 * 60;

function getRandomRestInterval() {
  return 3 * 60 + Math.floor(Math.random() * (2 * 60 + 1));
}

export default function Page() {
  const [isPaused, setIsPaused] = useState(false);
  const [restCountdown, setRestCountdown] = useState(0);
  const [endTimestamp, setEndTimestamp] = useState(
      Date.now() + TOTAL_TIME * 1000
  );
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);

  const randomRestIntervalRef = useRef(getRandomRestInterval());
  const shortBreakSoundRef = useRef(null);
  const finishSoundRef = useRef(null);

  const [nextRestTimestamp, setNextRestTimestamp] = useState(
      Date.now() + randomRestIntervalRef.current * 1000
  );

  useEffect(() => {
    if (isPaused) return;
    let interval;
    interval = setInterval(() => {
      const now = Date.now();
      const left = Math.max(0, Math.round((endTimestamp - now) / 1000));
      setTimeLeft(left);

      if (restCountdown > 0) {
        setRestCountdown((prev) => {
          if (prev === 1) {
            randomRestIntervalRef.current = getRandomRestInterval();
            setNextRestTimestamp(
                Date.now() + randomRestIntervalRef.current * 1000
            );
          }
          return prev > 0 ? prev - 1 : 0;
        });
      } else {
        if (left > 0 && now >= nextRestTimestamp) {
          playBeep(SOUND_PRESETS.gentle);
          setRestCountdown(10);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused, endTimestamp, restCountdown, nextRestTimestamp]);

  useEffect(() => {
    if (timeLeft === 0) {
      setIsPaused(true);
      playBeep("../assets/sounds/big_level_up.mp3");
    }
  }, [timeLeft]);

  useEffect(() => {
    return () => {
      if (shortBreakSoundRef.current) {
        shortBreakSoundRef.current.unloadAsync();
      }
      if (finishSoundRef.current) {
        finishSoundRef.current.unloadAsync();
      }
    };
  }, []);

  const isSwitchingRef = useRef(false);
  const handlePomodoroPress = () => {
    if (timeLeft <= 0) return;
    if (isSwitchingRef.current) return;
    isSwitchingRef.current = true;
    setIsPaused((prev) => {
      if (prev) {
        setEndTimestamp(Date.now() + timeLeft * 1000);
        setNextRestTimestamp(
            Date.now() + randomRestIntervalRef.current * 1000
        );
      }
      return !prev;
    });
    setTimeout(() => {
      isSwitchingRef.current = false;
    }, 300);
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s
        .toString()
        .padStart(2, "0")}`;
  };

  let statusText = "";
  if (timeLeft === 0) {
    statusText = "已完成";
  } else if (isPaused) {
    statusText = "暂停中";
  } else if (restCountdown > 0) {
    statusText = `休息中`;
  } else {
    statusText = "工作中";
  }

  const handleJumpToRest = () => {
    if (restCountdown > 0 || isPaused || timeLeft <= 0) return;
    const now = Date.now();
    const msToNextRest = nextRestTimestamp - now;
    if (msToNextRest > 3000) {
      const leftSec = Math.round((endTimestamp - now) / 1000);
      const secToNextRest = Math.round(msToNextRest / 1000);
      setEndTimestamp(
          now + 3000 + (leftSec - secToNextRest) * 1000
      );
      setTimeLeft(
          secToNextRest > 3 ? leftSec - (secToNextRest - 3) : leftSec
      );
      setNextRestTimestamp(now + 3000);
    }
  };

  return (
      <View style={styles.container}>
        {/* 右下角背景图片 */}
        <Image
            source={require("../assets/images/pomodoro_bg.png")}
            style={styles.pomodoroBg}
            resizeMode="contain"
        />

        {/* 整体浅灰色蒙版，内容下方，zIndex最小 */}
        <View style={styles.pageMask} pointerEvents="none" />

        {/* 只在移动端显示状态栏灰色蒙版 */}
        {Platform.OS !== "web" && (
            <>
              <StatusBar
                  barStyle="dark-content"
                  translucent
                  backgroundColor="transparent"
              />
              <View style={styles.statusBarMask} pointerEvents="none" />
            </>
        )}

        <Pressable onPress={handlePomodoroPress} style={styles.clock}>
          <Text style={styles.timeText}>{formatTime(timeLeft)}</Text>
          <Text style={styles.statusText}>{statusText}</Text>
        </Pressable>

        {/*<Pressable*/}
        {/*    onPress={handleJumpToRest}*/}
        {/*    style={[styles.testButton, { marginTop: 16 }]}*/}
        {/*>*/}
        {/*  <Text style={styles.testButtonText}>跳到下个休息前3秒</Text>*/}
        {/*</Pressable>*/}

        <Text style={styles.bottomText}>
          专注每一刻，成就更好的自己
        </Text>
      </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center"
  },
  pomodoroBg: {
    position: "absolute",
    width: 460,       // 你可以根据实际需求调整大小
    height: 460,
    right: -190,       // 让图片露出一部分在右下角
    bottom: -160,
    opacity: 0.5,
    zIndex: 0
  },
  pageMask: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255,201,142,0.11)",
    zIndex: 1,
  },
  statusBarMask: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: STATUSBAR_HEIGHT,
    backgroundColor: "rgba(220,220,220,0.7)",
    zIndex: 100,
  },
  clock: {
    width: 240,
    height: 240,
    borderRadius: 130,
    backgroundColor: "#ff7157",
    justifyContent: "center",
    alignItems: "center",
    elevation: 12,
    shadowColor: "#000",
    zIndex: 10,
  },
  timeText: {
    fontSize: 56,
    color: "#fff",
    fontWeight: "bold",
  },
  statusText: {
    fontSize: 30,
    color: "#fff",
    marginTop: 18,
  },
  testButton: {
    marginTop: 30,
    paddingVertical: 10,
    paddingHorizontal: 32,
    backgroundColor: "#FF6347",
    borderRadius: 8,
    zIndex: 10,
  },
  testButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  bottomText: {
    marginTop: 16,
    color: "#888",
    fontSize: 16,
    textAlign: "center",
    alignSelf: "center",
    zIndex: 10,
  },
});
