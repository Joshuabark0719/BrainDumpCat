import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Defs, Path, Stop, LinearGradient as SvgLinearGradient } from 'react-native-svg';

export default function ZenMode() {
  const router = useRouter();
  const [isActive, setIsActive] = useState(false);
  const [breathingPhase, setBreathingPhase] = useState('ready');
  const [phaseTimer, setPhaseTimer] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [showCompletion, setShowCompletion] = useState(false);
  const [totalSessions, setTotalSessions] = useState(0);

  const ringScale = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0.3)).current;
  
  const animationRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const totalTimerRef = useRef(null);

  useEffect(() => {
    loadSessionCount();
    return () => {
      clearAllTimers();
    };
  }, []);

  useEffect(() => {
    if (isActive) {
      startTotalTimer();
      runBreathingCycle();
    } else {
      clearAllTimers();
    }
  }, [isActive]);

  const loadSessionCount = async () => {
    try {
      const count = await AsyncStorage.getItem('zenSessionsCompleted');
      if (count) {
        setTotalSessions(parseInt(count));
      }
    } catch (error) {
      console.error('Error loading sessions:', error);
    }
  };

  const clearAllTimers = () => {
    if (animationRef.current) {
      clearTimeout(animationRef.current);
    }
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    if (totalTimerRef.current) {
      clearInterval(totalTimerRef.current);
    }
  };

  const startTotalTimer = () => {
    totalTimerRef.current = setInterval(() => {
      setTotalSeconds(prev => prev + 1);
    }, 1000);
  };

  const toggleBreathing = () => {
    if (!isActive) {
      setIsActive(true);
      setTotalSeconds(0);
      setCyclesCompleted(0);
    } else {
      setIsActive(false);
    }
  };

  const handleFinish = async () => {
    setIsActive(false);
    clearAllTimers();
    
    if (totalSeconds >= 12) {
      const newTotal = totalSessions + 1;
      await AsyncStorage.setItem('zenSessionsCompleted', newTotal.toString());
      setTotalSessions(newTotal);
      setShowCompletion(true);
    } else {
      router.back();
    }
  };

  const runBreathingCycle = () => {
    breatheIn();
  };

  const breatheIn = () => {
    if (!isActive) return;
    setBreathingPhase('inhale');
    setPhaseTimer(4);

    // Countdown timer
    let time = 4;
    timerIntervalRef.current = setInterval(() => {
      time--;
      setPhaseTimer(time);
      if (time <= 0) {
        clearInterval(timerIntervalRef.current);
      }
    }, 1000);

    Animated.parallel([
      Animated.timing(ringScale, {
        toValue: 1.15,
        duration: 4000,
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, {
        toValue: 0.8,
        duration: 4000,
        useNativeDriver: true,
      }),
    ]).start();

    animationRef.current = setTimeout(() => {
      if (isActive) holdIn();
    }, 4000);
  };

  const holdIn = () => {
    if (!isActive) return;
    setBreathingPhase('hold');
    setPhaseTimer(7);

    let time = 7;
    timerIntervalRef.current = setInterval(() => {
      time--;
      setPhaseTimer(time);
      if (time <= 0) {
        clearInterval(timerIntervalRef.current);
      }
    }, 1000);

    animationRef.current = setTimeout(() => {
      if (isActive) breatheOut();
    }, 7000);
  };

  const breatheOut = () => {
    if (!isActive) return;
    setBreathingPhase('exhale');
    setPhaseTimer(8);

    let time = 8;
    timerIntervalRef.current = setInterval(() => {
      time--;
      setPhaseTimer(time);
      if (time <= 0) {
        clearInterval(timerIntervalRef.current);
      }
    }, 1000);

    Animated.parallel([
      Animated.timing(ringScale, {
        toValue: 1,
        duration: 8000,
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, {
        toValue: 0.3,
        duration: 8000,
        useNativeDriver: true,
      }),
    ]).start();

    animationRef.current = setTimeout(() => {
      setCyclesCompleted(prev => prev + 1);
      if (isActive) breatheIn();
    }, 8000);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getPhaseInstruction = () => {
    switch (breathingPhase) {
      case 'inhale':
        return 'BREATHE IN';
      case 'hold':
        return 'HOLD';
      case 'exhale':
        return 'BREATHE OUT';
      default:
        return 'TAP TO START';
    }
  };

  const finishCompletion = () => {
    setShowCompletion(false);
    setTotalSeconds(0);
    setCyclesCompleted(0);
    setBreathingPhase('ready');
    router.back();
  };

  if (showCompletion) {
    return (
      <LinearGradient
        colors={['#EBD9C5', '#A8C5C5']}
        locations={[0, 1]}
        style={styles.container}
      >
        <View style={styles.completionContainer}>
          <Text style={styles.completionEmoji}>✨</Text>
          <Text style={styles.completionTitle}>Well done</Text>
          <Text style={styles.completionTime}>{formatTime(totalSeconds)}</Text>
          <Text style={styles.completionSubtitle}>
            {cyclesCompleted} breathing cycles
          </Text>
          
          <View style={styles.statsContainer}>
            <Text style={styles.statsLabel}>TOTAL SESSIONS</Text>
            <Text style={styles.statsNumber}>{totalSessions}</Text>
          </View>

          <TouchableOpacity onPress={finishCompletion} style={styles.doneButton}>
            <Text style={styles.doneButtonText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#EBD9C5', '#A8C5C5']}
      locations={[0, 1]}
      style={styles.container}
    >
      {/* Top Section */}
      <View style={styles.topSection}>
        {/* X Button */}
        <TouchableOpacity onPress={handleFinish} style={styles.closeButton}>
          <Text style={styles.closeIcon}>✕</Text>
        </TouchableOpacity>

        {/* Title */}
        <Text style={styles.pageTitle}>Take a Deep Breath</Text>
      </View>

      {/* Center Breathing Section */}
      <View style={styles.centerSection}>
        {/* Breathing Circle with Ring */}
        <View style={styles.breathingContainer}>
          {/* Animated Ring */}
          <Animated.View
            style={[
              styles.breathingRing,
              {
                transform: [{ scale: ringScale }],
                opacity: ringOpacity,
              },
            ]}
          />

          {/* Play/Pause Button */}
          <TouchableOpacity onPress={toggleBreathing} style={styles.playButton}>
            {!isActive ? (
              // Play Icon
              <Svg width="32" height="32" viewBox="0 0 32 32">
                <Defs>
                  <SvgLinearGradient id="playGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor="#A8C5C5" />
                    <Stop offset="100%" stopColor="#7FA9A9" />
                  </SvgLinearGradient>
                </Defs>
                <Path
                  d="M10 6 L26 16 L10 26 Z"
                  fill="url(#playGradient)"
                />
              </Svg>
            ) : (
              // Pause Icon
              <Svg width="32" height="32" viewBox="0 0 32 32">
                <Defs>
                  <SvgLinearGradient id="pauseGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor="#A8C5C5" />
                    <Stop offset="100%" stopColor="#7FA9A9" />
                  </SvgLinearGradient>
                </Defs>
                <Path d="M10 6 L14 6 L14 26 L10 26 Z" fill="url(#pauseGradient)" />
                <Path d="M18 6 L22 6 L22 26 L18 26 Z" fill="url(#pauseGradient)" />
              </Svg>
            )}
          </TouchableOpacity>

          {/* Live Phase Instruction */}
          {isActive && (
            <View style={styles.instructionContainer}>
              <Text style={styles.phaseInstruction}>{getPhaseInstruction()}</Text>
              <Text style={styles.phaseCounter}>{phaseTimer}</Text>
            </View>
          )}
        </View>

        {/* Heading Section */}
        <View style={styles.headingSection}>
          <View style={styles.headingRow}>
            <Text style={styles.mainHeading}>Relax</Text>
            <Text style={styles.arrowIcon}>›</Text>
          </View>
          <Text style={styles.subtitle}>Quiet your mind and relieve stress</Text>
        </View>
      </View>

      {/* Bottom Section - Technique */}
      <View style={styles.bottomSection}>
        <View style={styles.techniqueSection}>
          <Text style={styles.techniqueLabel}>Technique:</Text>
          <View style={styles.techniqueRow}>
            <Text style={styles.techniqueName}>4-7-8 Breathing</Text>
            <Text style={styles.infoIcon}>ⓘ</Text>
          </View>
          <View style={styles.techniqueDivider} />
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topSection: {
    paddingTop: 60,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    left: 24,
    top: 60,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(107, 91, 71, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    fontSize: 22,
    color: '#FFFFFF',
    fontWeight: '300',
  },
  pageTitle: {
    fontFamily: 'Poppins-Light',
    fontSize: 26,
    color: '#6B5B47',
    fontWeight: '300',
    marginTop: 8,
    letterSpacing: 0.5,
  },
  
  // Center Breathing Section
  centerSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  breathingContainer: {
    width: 280,
    height: 280,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 50,
  },
  breathingRing: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    borderWidth: 2,
    borderColor: '#A8C5C5',
  },
  playButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  
  // Live Instructions
  instructionContainer: {
    position: 'absolute',
    alignItems: 'center',
    top: -60,
  },
  phaseInstruction: {
    fontFamily: 'Poppins-Light',
    fontSize: 20,
    color: '#6B5B47',
    fontWeight: '300',
    letterSpacing: 2,
    marginBottom: 4,
  },
  phaseCounter: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 48,
    color: '#8A7055',
    fontWeight: '600',
  },
  
  // Heading Section
  headingSection: {
    alignItems: 'center',
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  mainHeading: {
    fontFamily: 'Poppins-Light',
    fontSize: 42,
    color: '#FFFFFF',
    fontWeight: '300',
    letterSpacing: 1,
  },
  arrowIcon: {
    fontSize: 48,
    color: 'rgba(255, 255, 255, 0.6)',
    marginLeft: 12,
    fontWeight: '200',
  },
  subtitle: {
    fontFamily: 'Poppins-Light',
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '300',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  
  // Bottom Section
  bottomSection: {
    paddingBottom: 60,
    alignItems: 'center',
  },
  techniqueSection: {
    alignItems: 'center',
  },
  techniqueLabel: {
    fontFamily: 'Poppins-Light',
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 6,
  },
  techniqueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  techniqueName: {
    fontFamily: 'Poppins-Regular',
    fontSize: 16,
    color: '#FFFFFF',
    marginRight: 6,
  },
  infoIcon: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  techniqueDivider: {
    width: 200,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginTop: 4,
  },
  
  // Completion Screen
  completionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  completionEmoji: {
    fontSize: 72,
    marginBottom: 20,
  },
  completionTitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 32,
    color: '#6B5B47',
    fontWeight: '400',
    marginBottom: 8,
  },
  completionTime: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 48,
    color: '#B89968',
    fontWeight: '600',
    marginBottom: 8,
  },
  completionSubtitle: {
    fontFamily: 'Poppins-Light',
    fontSize: 16,
    color: '#8A7055',
    marginBottom: 40,
  },
  statsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    paddingHorizontal: 48,
    paddingVertical: 24,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 40,
  },
  statsLabel: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: '#8A7055',
    letterSpacing: 1,
    marginBottom: 8,
    opacity: 0.8,
  },
  statsNumber: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 52,
    color: '#6B5B47',
    fontWeight: '600',
  },
  doneButton: {
    backgroundColor: '#B89968',
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 28,
    shadowColor: '#B89968',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  doneButtonText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});