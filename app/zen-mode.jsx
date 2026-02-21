import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function ZenMode() {
  const router = useRouter();
  const [breathingPhase, setBreathingPhase] = useState('ready');
  const [isBreathing, setIsBreathing] = useState(false);
  const [phaseTimer, setPhaseTimer] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [showCompletion, setShowCompletion] = useState(false);
  const [totalSessions, setTotalSessions] = useState(0);

  const circleScale = useRef(new Animated.Value(1)).current;
  const centerDotOpacity = useRef(new Animated.Value(1)).current;
  const borderGlow = useRef(new Animated.Value(0.2)).current;
  
  const breathingIntervalRef = useRef(null);
  const phaseIntervalRef = useRef(null);
  const totalTimerRef = useRef(null);

  useEffect(() => {
    loadSessionCount();
    return () => {
      // Cleanup on unmount
      clearAllIntervals();
    };
  }, []);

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

  const clearAllIntervals = () => {
    if (breathingIntervalRef.current) {
      clearInterval(breathingIntervalRef.current);
    }
    if (phaseIntervalRef.current) {
      clearInterval(phaseIntervalRef.current);
    }
    if (totalTimerRef.current) {
      clearInterval(totalTimerRef.current);
    }
  };

  const handlePressIn = () => {
    // User pressed - start breathing
    setIsBreathing(true);
    setTotalDuration(0);
    startBreathingCycle();
    
    // Start total session timer
    totalTimerRef.current = setInterval(() => {
      setTotalDuration(prev => prev + 1);
    }, 1000);
  };

  const handlePressOut = async () => {
    // User released - stop breathing
    setIsBreathing(false);
    clearAllIntervals();
    
    // Reset animations
    Animated.parallel([
      Animated.timing(circleScale, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(borderGlow, {
        toValue: 0.2,
        duration: 500,
        useNativeDriver: false,
      }),
    ]).start();

    // Show completion if session was long enough (at least 12 seconds = 1 cycle)
    if (totalDuration >= 12) {
      const newTotal = totalSessions + 1;
      await AsyncStorage.setItem('zenSessionsCompleted', newTotal.toString());
      setTotalSessions(newTotal);
      setShowCompletion(true);
    } else {
      // Reset to ready state
      setBreathingPhase('ready');
      setPhaseTimer(0);
      setCyclesCompleted(0);
    }
  };

  const startBreathingCycle = () => {
    runBreathingSequence();
  };

  const runBreathingSequence = () => {
    // Inhale phase - 4 seconds
    setBreathingPhase('inhale');
    setPhaseTimer(4);
    
    // Countdown timer for phase
    let timeLeft = 4;
    phaseIntervalRef.current = setInterval(() => {
      timeLeft -= 1;
      setPhaseTimer(timeLeft);
      if (timeLeft <= 0) {
        clearInterval(phaseIntervalRef.current);
      }
    }, 1000);

    // Border brightens
    Animated.timing(borderGlow, {
      toValue: 1,
      duration: 4000,
      useNativeDriver: false,
    }).start();

    // Circle expands
    Animated.parallel([
      Animated.timing(circleScale, {
        toValue: 1.6,
        duration: 4000,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(centerDotOpacity, {
          toValue: 0.3,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(centerDotOpacity, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      // Hold-in phase - 2 seconds
      setBreathingPhase('hold-in');
      setPhaseTimer(2);
      
      let holdTime = 2;
      phaseIntervalRef.current = setInterval(() => {
        holdTime -= 1;
        setPhaseTimer(holdTime);
        if (holdTime <= 0) {
          clearInterval(phaseIntervalRef.current);
        }
      }, 1000);

      Animated.timing(borderGlow, {
        toValue: 0.9,
        duration: 2000,
        useNativeDriver: false,
      }).start();

      setTimeout(() => {
        // Exhale phase - 4 seconds
        setBreathingPhase('exhale');
        setPhaseTimer(4);
        
        let exhaleTime = 4;
        phaseIntervalRef.current = setInterval(() => {
          exhaleTime -= 1;
          setPhaseTimer(exhaleTime);
          if (exhaleTime <= 0) {
            clearInterval(phaseIntervalRef.current);
          }
        }, 1000);

        Animated.timing(borderGlow, {
          toValue: 0.3,
          duration: 4000,
          useNativeDriver: false,
        }).start();

        Animated.parallel([
          Animated.timing(circleScale, {
            toValue: 1,
            duration: 4000,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(centerDotOpacity, {
              toValue: 0.3,
              duration: 2000,
              useNativeDriver: true,
            }),
            Animated.timing(centerDotOpacity, {
              toValue: 1,
              duration: 2000,
              useNativeDriver: true,
            }),
          ]),
        ]).start(() => {
          // Hold-out phase - 2 seconds
          setBreathingPhase('hold-out');
          setPhaseTimer(2);
          
          let holdOutTime = 2;
          phaseIntervalRef.current = setInterval(() => {
            holdOutTime -= 1;
            setPhaseTimer(holdOutTime);
            if (holdOutTime <= 0) {
              clearInterval(phaseIntervalRef.current);
            }
          }, 1000);

          Animated.timing(borderGlow, {
            toValue: 0.2,
            duration: 2000,
            useNativeDriver: false,
          }).start();

          setTimeout(() => {
            setCyclesCompleted(prev => prev + 1);
            if (isBreathing) {
              runBreathingSequence(); // Continue loop
            }
          }, 2000);
        });
      }, 2000);
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getBreathingText = () => {
    switch (breathingPhase) {
      case 'ready':
        return { main: 'READY', sub: 'Press and hold to breathe' };
      case 'inhale':
        return { main: 'BREATHE IN', sub: `${phaseTimer}s` };
      case 'hold-in':
        return { main: 'HOLD', sub: `${phaseTimer}s` };
      case 'exhale':
        return { main: 'BREATHE OUT', sub: `${phaseTimer}s` };
      case 'hold-out':
        return { main: 'HOLD', sub: `${phaseTimer}s` };
      default:
        return { main: 'BREATHE', sub: '' };
    }
  };

  const breathingText = getBreathingText();

  const borderColor = borderGlow.interpolate({
    inputRange: [0.2, 1],
    outputRange: ['rgba(184, 153, 104, 0.2)', 'rgba(212, 184, 150, 1)'],
  });

  const finishCompletion = () => {
    setShowCompletion(false);
    setBreathingPhase('ready');
    setPhaseTimer(0);
    setCyclesCompleted(0);
    setTotalDuration(0);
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
          <Text style={styles.completionTitle}>Well Done</Text>
          <Text style={styles.completionSubtitle}>
            {formatTime(totalDuration)} of mindful breathing
          </Text>
          <Text style={styles.completionSubtitle}>
            {cyclesCompleted} cycles completed
          </Text>
          
          <View style={styles.statsContainer}>
            <Text style={styles.statsLabel}>Total Sessions</Text>
            <Text style={styles.statsNumber}>{totalSessions}</Text>
          </View>

          <TouchableOpacity
            onPress={finishCompletion}
            style={styles.doneButton}
          >
            <Text style={styles.doneButtonText}>Done</Text>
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
      {/* Illuminating Border */}
      <Animated.View 
        style={[
          styles.borderFrame,
          {
            borderColor: borderColor,
            shadowColor: borderColor,
            shadowOpacity: 0.6,
          }
        ]} 
      />

      {/* Exit Button */}
      <TouchableOpacity onPress={() => router.back()} style={styles.exitButton}>
        <Text style={styles.exitText}>✕</Text>
      </TouchableOpacity>

      {/* Session Timer */}
      {isBreathing && (
        <View style={styles.timerContainer}>
          <Text style={styles.timerText}>{formatTime(totalDuration)}</Text>
        </View>
      )}

      {/* Cycles Counter */}
      {isBreathing && cyclesCompleted > 0 && (
        <View style={styles.cyclesContainer}>
          <Text style={styles.cyclesText}>{cyclesCompleted}</Text>
          <Text style={styles.cyclesLabel}>cycles</Text>
        </View>
      )}

      {/* Pressable Breathing Area - Centered */}
      <Pressable 
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={styles.breathingArea}
      >
        <View style={styles.circleContainer}>
          <Svg height="500" width="500" style={styles.svg} viewBox="0 0 500 500">
            <Defs>
              <RadialGradient id="circleGradient" cx="50%" cy="50%">
                <Stop offset="0%" stopColor="#D4B896" stopOpacity="1" />
                <Stop offset="50%" stopColor="#B89968" stopOpacity="1" />
                <Stop offset="100%" stopColor="#A08050" stopOpacity="0.9" />
              </RadialGradient>
              
              <RadialGradient id="glowGradient" cx="50%" cy="50%">
                <Stop offset="0%" stopColor="#F5E6D3" stopOpacity="0" />
                <Stop offset="40%" stopColor="#D4B896" stopOpacity="0.3" />
                <Stop offset="70%" stopColor="#B89968" stopOpacity="0.2" />
                <Stop offset="100%" stopColor="#A08050" stopOpacity="0" />
              </RadialGradient>
            </Defs>

            <Circle cx="250" cy="250" r="220" fill="url(#glowGradient)" opacity="0.6" />
            <Circle cx="250" cy="250" r="190" fill="url(#glowGradient)" opacity="0.8" />

            <AnimatedCircle
              cx="250"
              cy="250"
              r="150"
              fill="url(#circleGradient)"
              scale={circleScale}
            />
          </Svg>

          <Animated.View style={[styles.centerDot, { opacity: centerDotOpacity }]} />

          {/* Center Text */}
          <View style={styles.centerTextContainer}>
            <Text style={styles.mainText}>{breathingText.main}</Text>
            <Text style={styles.subText}>{breathingText.sub}</Text>
          </View>
        </View>
      </Pressable>

      {/* Bottom Instruction */}
      <View style={styles.bottomContainer}>
        {!isBreathing ? (
          <Text style={styles.instructionText}>Press and hold the circle</Text>
        ) : (
          <Text style={styles.instructionText}>Release to stop</Text>
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  borderFrame: {
    position: 'absolute',
    top: 15,
    left: 15,
    right: 15,
    bottom: 15,
    borderWidth: 2.5,
    borderRadius: 35,
    borderColor: 'rgba(184, 153, 104, 0.2)',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 15,
  },
  exitButton: {
    position: 'absolute',
    top: 50,
    left: 30,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  exitText: {
    fontSize: 20,
    color: '#8A7055',
    fontWeight: '300',
  },
  timerContainer: {
    position: 'absolute',
    top: 50,
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    zIndex: 10,
  },
  timerText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 18,
    color: '#8A7055',
    fontWeight: '500',
  },
  cyclesContainer: {
    position: 'absolute',
    top: 50,
    right: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    zIndex: 10,
  },
  cyclesText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 20,
    color: '#8A7055',
    fontWeight: '600',
  },
  cyclesLabel: {
    fontFamily: 'Poppins-Light',
    fontSize: 10,
    color: '#8A7055',
    opacity: 0.8,
    marginTop: -2,
  },
  breathingArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleContainer: {
    width: 500,
    height: 500,
    justifyContent: 'center',
    alignItems: 'center',
  },
  svg: {
    position: 'absolute',
  },
  centerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
    shadowColor: '#B89968',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  centerTextContainer: {
    position: 'absolute',
    alignItems: 'center',
  },
  mainText: {
    fontFamily: 'Poppins-Light',
    fontSize: 28,
    color: '#6B5B47',
    fontWeight: '300',
    letterSpacing: 2,
    marginBottom: 4,
  },
  subText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 40,
    color: '#8A7055',
    fontWeight: '600',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 80,
    width: '100%',
    alignItems: 'center',
  },
  instructionText: {
    fontFamily: 'Poppins-Light',
    fontSize: 14,
    color: '#8A7055',
    opacity: 0.7,
    letterSpacing: 0.5,
  },
  
  // Completion screen
  completionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  completionEmoji: {
    fontSize: 80,
    marginBottom: 24,
  },
  completionTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 36,
    color: '#6B5B47',
    fontWeight: '600',
    marginBottom: 16,
  },
  completionSubtitle: {
    fontFamily: 'Poppins-Light',
    fontSize: 16,
    color: '#8A7055',
    textAlign: 'center',
    marginBottom: 8,
  },
  statsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    paddingHorizontal: 50,
    paddingVertical: 28,
    borderRadius: 24,
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 40,
    shadowColor: '#B89968',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  statsLabel: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: '#8A7055',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    opacity: 0.8,
  },
  statsNumber: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 56,
    color: '#6B5B47',
    fontWeight: '600',
  },
  doneButton: {
    backgroundColor: '#B89968',
    paddingHorizontal: 56,
    paddingVertical: 18,
    borderRadius: 30,
    shadowColor: '#B89968',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  doneButtonText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
    letterSpacing: 1,
  },
});