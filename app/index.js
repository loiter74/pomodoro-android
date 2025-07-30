import React, { useState, useEffect, useRef } from "react";
import { StyleSheet, Text, View, Pressable, Vibration, Image } from "react-native";
import { Audio } from "expo-av";
import pomodoroBg from "../assets/images/pomodoro_bg.png";
import "./index.css";
import { playBeep, SOUND_PRESETS } from "./audioUtils";

const TOTAL_TIME = 90 * 60;

function getRandomRestInterval() {
  return 3 * 60 + Math.floor(Math.random() * (2 * 60 + 1));
}

export default function Page() {
  const [isPaused, setIsPaused] = useState(false);
  const [restCountdown, setRestCountdown] = useState(0);

  const [endTimestamp, setEndTimestamp] = useState(Date.now() + TOTAL_TIME * 1000);
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);

  const randomRestIntervalRef = useRef(getRandomRestInterval());
  const shortBreakSoundRef = useRef(null);
  const finishSoundRef = useRef(null);

  // 记录下次休息的目标时间戳
  const [nextRestTimestamp, setNextRestTimestamp] = useState(Date.now() + randomRestIntervalRef.current * 1000);

  // 计时主循环：每秒刷新一次剩余时间（用时间戳差）
  useEffect(() => {
    if (isPaused) return;
    let interval;
    if (restCountdown > 0) {
      // 休息期间，只处理休息倒计时
      interval = setInterval(() => {
        setRestCountdown((prev) => {
          if (prev === 1) {
            // 休息结束，设置下次休息时间
            randomRestIntervalRef.current = getRandomRestInterval();
            setNextRestTimestamp(Date.now() + randomRestIntervalRef.current * 1000);
          }
          return prev > 0 ? prev - 1 : 0;
        });
      }, 1000);
    } else {
      // 工作期间，处理主倒计时和休息触发
      interval = setInterval(() => {
        const now = Date.now();
        const left = Math.max(0, Math.round((endTimestamp - now) / 1000));
        setTimeLeft(left);

        // 休息触发
        if (left > 0 && now >= nextRestTimestamp) {
          setRestCountdown(10);
          //Vibration.vibrate(1000);
          playBeep(SOUND_PRESETS.gentle); // 或你喜欢的预设;
        }
      }, 300);
    }
    return () => clearInterval(interval);
  }, [isPaused, endTimestamp, restCountdown, nextRestTimestamp]);

  // 计时结束
  useEffect(() => {
    if (timeLeft === 0) {
      setIsPaused(true);
      playBeep("../assets/sounds/big_level_up.mp3");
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

  // 点击大番茄：只切换 isPaused
  const isSwitchingRef = useRef(false);
  const handlePomodoroPress = () => {
    if (timeLeft <= 0) return;
    if (isSwitchingRef.current) return;
    isSwitchingRef.current = true;
    setIsPaused((prev) => {
      // 切换暂停/继续时，更新目标时间戳
      if (prev) {
        // 继续
        setEndTimestamp(Date.now() + timeLeft * 1000);
        setNextRestTimestamp(Date.now() + randomRestIntervalRef.current * 1000);
      }
      return !prev;
    });
    setTimeout(() => {
      isSwitchingRef.current = false;
    }, 300);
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
    statusText = `休息中`;
  } else {
    statusText = "工作中";
  }

  const handleTestSound = async () => {
    try {
      // 这里用提示音文件，也可以换成其他音频
      const { sound } = await Audio.Sound.createAsync(
          require("../assets/sounds/small_level_up.mp3")
      );
      await sound.playAsync();
      // 播放完后卸载，避免内存泄漏
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (err) {
      console.log("测试声音失败：", err);
    }
  };

  // 跳到下个休息点前3秒
  const handleJumpToRest = () => {
    if (restCountdown > 0 || isPaused || timeLeft <= 0) return;
    const now = Date.now();
    const msToNextRest = nextRestTimestamp - now;
    if (msToNextRest > 3000) {
      // 计算剩余秒数
      const leftSec = Math.round((endTimestamp - now) / 1000);
      const secToNextRest = Math.round(msToNextRest / 1000);
      // 让 endTimestamp 只剩下3秒到下次休息点
      setEndTimestamp(now + 3000 + (leftSec - secToNextRest) * 1000);
      setTimeLeft(secToNextRest > 3 ? leftSec - (secToNextRest - 3) : leftSec);
      setNextRestTimestamp(now + 3000); // !!! 新增：让下次休息时间就是3秒后
    }
  };

  return (
      <View style={styles.container}>
        <Image source={pomodoroBg} style={styles.pomodoroBg} resizeMode="contain" />
        <Pressable onPress={handlePomodoroPress} style={styles.clock}>
          <Text style={styles.timeText}>{formatTime(timeLeft)}</Text>
          <Text style={styles.statusText}>{statusText}</Text>
        </Pressable>

        {/*/!* 主动测试声音的按钮 *!/*/}
        {/*<Pressable onPress={handleTestSound} style={styles.testButton}>*/}
        {/*  <Text style={styles.testButtonText}>测试提示音</Text>*/}
        {/*</Pressable>*/}
        {/*/!* 跳到下个休息点前3秒 *!/*/}
        {/*<Pressable onPress={handleJumpToRest} style={[styles.testButton, {marginTop: 16}]}>*/}
        {/*  <Text style={styles.testButtonText}>跳到下个休息前3秒</Text>*/}
        {/*</Pressable>*/}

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
  clock: {
    width: 250,
    height: 250,
    borderRadius: 130,
    backgroundColor: "#ff7157",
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
  pomodoroBg: {
    position: "absolute",
    width: 460,
    height: 460,
    right: -200,
    bottom: -150,
    opacity: 0.5,
    zIndex: -1
  },
  testButton: {
    marginTop: 30,
    paddingVertical: 10,
    paddingHorizontal: 32,
    backgroundColor: "#FF6347",
    borderRadius: 8,
  },
  testButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  }
});
