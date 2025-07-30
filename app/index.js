import React, { useState, useEffect, useRef } from "react";
import { StyleSheet, Text, View, Pressable , Vibration, Image } from "react-native";
import { Audio } from "expo-av";
import pomodoroBg from "../assets/images/pomodoro_bg.png";
import "./index.css"; // 这里引入全局CSS

// 总时长90分钟（秒）
const TOTAL_TIME = 90 * 60;

function getRandomRestInterval() {
  // 返回3~5分钟之间的随机秒数
  return 3 * 60 + Math.floor(Math.random() * (2 * 60 + 1));
}

export default function Page() {
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [isPaused, setIsPaused] = useState(false);
  const [restCountdown, setRestCountdown] = useState(0);

  const restTimerRef = useRef(null);
  const mainTimerRef = useRef(null);
  const randomRestIntervalRef = useRef(getRandomRestInterval());
  const shortBreakSoundRef = useRef(null);
  const finishSoundRef = useRef(null);

  // 加载提示音
  async function playRestSound() {
    try {
      if (shortBreakSoundRef.current) {
        await shortBreakSoundRef.current.unloadAsync();
        shortBreakSoundRef.current = null;
      }
      const { sound } = await Audio.Sound.createAsync(
          require("../assets/sounds/small_level_up.mp3")
      );
      shortBreakSoundRef.current = sound;
      await sound.playAsync();
    } catch (err) {
      console.log(err);
    }
  }

  async function playFinishSound() {
    try {
      if (finishSoundRef.current) {
        await finishSoundRef.current.unloadAsync();
        finishSoundRef.current = null;
      }
      const { sound } = await Audio.Sound.createAsync(
          require("../assets/sounds/big_level_up.mp3")
      );
      finishSoundRef.current = sound;
      await sound.playAsync();
    } catch (err) {
      console.log("播放结束音效失败：", err);
    }
  }

  // 主倒计时
  useEffect(() => {
    if (isPaused || timeLeft <= 0) return;
    mainTimerRef.current = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(mainTimerRef.current);
  }, [isPaused, timeLeft]);

  // 休息提示逻辑
  useEffect(() => {
    if (isPaused || restCountdown > 0 || timeLeft <= 0) return;
    restTimerRef.current = setTimeout(() => {
      setRestCountdown(10); // 休息10秒
      Vibration.vibrate(1000); // 振动1秒
      playRestSound();
    }, randomRestIntervalRef.current * 1000);

    return () => clearTimeout(restTimerRef.current);
  }, [isPaused, restCountdown, timeLeft]);

  // 休息倒计时
  useEffect(() => {
    if (restCountdown === 0) return;
    const timer = setInterval(() => {
      setRestCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [restCountdown]);

  // 休息结束后，设置下次休息时间
  useEffect(() => {
    if (restCountdown === 0 && timeLeft > 0) {
      randomRestIntervalRef.current = getRandomRestInterval();
    }
  }, [restCountdown, timeLeft]);

  // 计时结束
  useEffect(() => {
    if (timeLeft === 0) {
      setIsPaused(true);
      clearTimeout(restTimerRef.current);
      clearInterval(mainTimerRef.current);
      playFinishSound(); // 播放结束音效
    }
  }, [timeLeft]);

  // 卸载时释放音频资源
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

// 点击大番茄：只切换 isPaused
  const handlePomodoroPress = () => {
    if (timeLeft <= 0) return;
    if (isSwitchingRef.current) return; // 连续点击时直接return
    isSwitchingRef.current = true;
    setIsPaused((prev) => !prev);
    setTimeout(() => {
      isSwitchingRef.current = false;
    }, 300); // 300ms内不再响应点击
  };

  // 格式化时间
  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // 状态显示文案
  let statusText = "";
  if (timeLeft === 0) {
    statusText = "已完成";
  } else if (isPaused) {
    statusText = "暂停中";
  } else if (restCountdown > 0) {
    statusText = `休息剩余：${restCountdown}s`;
  } else {
    statusText = "工作中";
  }

  return (
      <View style={styles.container}>
        {/* 右下角背景番茄装饰 */}
        <Image
            source={pomodoroBg}
            style={styles.pomodoroBg}
            resizeMode="contain"
        />

        {/* 主番茄 */}
        <Pressable  onPress={handlePomodoroPress} style={styles.clock}>
          <Text style={styles.timeText}>{formatTime(timeLeft)}</Text>
          <Text style={styles.statusText}>{statusText}</Text>
        </Pressable >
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
  // 主番茄
  clock: {
    width: 250,
    height: 250,
    borderRadius: 130,
    backgroundColor: "#FF6347",
    justifyContent: "center",
    alignItems: "center",
    elevation: 12,
    shadowColor: "#000"
  },
  timeText: {
    fontSize: 56,
    color: "#fff",
    fontWeight: "bold"
  },
  statusText: {
    fontSize: 30,
    color: "#fff",
    marginTop: 18
  },
  // 右下角背景番茄
  pomodoroBg: {
    position: "absolute",
    width: 460,      // 比主番茄稍大
    height: 460,
    right: -200,      // 让图片部分露出
    bottom: -150,     // 让图片部分露出
    opacity: 0.5,   // 淡化
    zIndex: -1       // 保证在主番茄后面
  }
});