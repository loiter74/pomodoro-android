import React, { useState, useEffect, useRef } from "react";
import { StyleSheet, Text, View, TouchableOpacity, Vibration, Image} from "react-native";
import { Audio } from "expo-av";
import pomodoroBg from "../assets/images/pomodoro_bg.png";

// 总时长90分钟（秒）
const TOTAL_TIME = 90 * 60;

function getRandomRestInterval() {
  // 返回3~5分钟之间的随机秒数
  return 3 * 60 + Math.floor(Math.random() * (2 * 60 + 1));
}

export default function Page() {
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [isPaused, setIsPaused] = useState(false);
  const [status, setStatus] = useState("工作中"); // "工作中"、"休息中"、"暂停中"、"已完成"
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
    }, 1000, );
    return () => clearInterval(mainTimerRef.current);
  }, [isPaused, timeLeft]);

  // 休息提示逻辑
  useEffect(() => {
    if (isPaused || status !== "工作中" || timeLeft <= 0) return;
    restTimerRef.current = setTimeout(() => {
      setStatus("休息中");
      setRestCountdown(10); // 休息10秒
      Vibration.vibrate(1000); // 振动1秒
      playRestSound();
    }, randomRestIntervalRef.current * 1000);

    return () => clearTimeout(restTimerRef.current);
  }, [isPaused, status, timeLeft]);

  // 休息倒计时
  useEffect(() => {
    if (restCountdown === 0) return;
    const timer = setInterval(() => {
      setRestCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [restCountdown]);

  // 休息结束后，恢复工作状态并设置下次休息时间
  useEffect(() => {
    if (restCountdown === 0 && status === "休息中") {
      setStatus("工作中");
      randomRestIntervalRef.current = getRandomRestInterval();
    }
  }, [restCountdown, status]);

  // 点击大番茄：暂停/恢复
  const handleTomatoPress = () => {
    if (timeLeft <= 0) return;
    setIsPaused((prev) => !prev);
    if (!isPaused) {
      setStatus("暂停中");
    } else {
      setStatus(restCountdown > 0 ? "休息中" : "工作中");
    }
  };

  // 格式化时间
  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // 计时结束
  useEffect(() => {
    if (timeLeft === 0) {
      setStatus("已完成");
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

  return (
      <View style={styles.container}>
        {/* 右下角背景番茄装饰 */}
        <Image
            source={pomodoroBg}
            style={styles.pomodoroBg}
            resizeMode="contain"
        />

        {/* 主番茄 */}
        <TouchableOpacity onPress={handleTomatoPress} style={styles.clock}>
          <Text style={styles.timeText}>{formatTime(timeLeft)}</Text>
          <Text style={styles.statusText}>{status}</Text>
        </TouchableOpacity>

        {/* 其他说明文字 */}
        {/* <Text style={styles.tip}>点击大番茄可暂停/恢复</Text>
    <Text style={styles.tip2}>每3-5分钟随机弹出10秒“休息中”</Text> */}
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