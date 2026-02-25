import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar } from 'react-native-calendars';

export default function Archive() {
  const router = useRouter();
  const [thoughts, setThoughts] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [markedDates, setMarkedDates] = useState({});
  const [selectedDayThoughts, setSelectedDayThoughts] = useState([]);
  const [editingThought, setEditingThought] = useState(null);
  const [editText, setEditText] = useState('');

  useEffect(() => {
    loadThoughts();
  }, []);

  useEffect(() => {
    if (thoughts.length > 0) {
      createMarkedDates();
    }
  }, [thoughts]);

  useEffect(() => {
    if (selectedDate) {
      filterThoughtsByDate(selectedDate);
    }
  }, [selectedDate, thoughts]);

  const loadThoughts = async () => {
    try {
      const stored = await AsyncStorage.getItem('thoughts');
      if (stored) {
        const parsed = JSON.parse(stored);
        setThoughts(parsed);
        
        const today = new Date().toISOString().split('T')[0];
        setSelectedDate(today);
      }
    } catch (error) {
      console.error('Error loading thoughts:', error);
    }
  };

  const createMarkedDates = () => {
    const marked = {};
    
    thoughts.forEach(thought => {
      const date = thought.timestamp.split('T')[0];
      
      if (!marked[date]) {
        marked[date] = {
          marked: true,
          dotColor: '#B89968',
          count: 1,
        };
      } else {
        marked[date].count += 1;
      }
    });

    if (selectedDate && marked[selectedDate]) {
      marked[selectedDate] = {
        ...marked[selectedDate],
        selected: true,
        selectedColor: '#A8C5C5',
      };
    } else if (selectedDate) {
      marked[selectedDate] = {
        selected: true,
        selectedColor: '#A8C5C5',
      };
    }

    setMarkedDates(marked);
  };

  const filterThoughtsByDate = (date) => {
    const filtered = thoughts.filter(thought => 
      thought.timestamp.startsWith(date)
    );
    setSelectedDayThoughts(filtered);
  };

  const onDayPress = (day) => {
    setSelectedDate(day.dateString);
  };

  const deleteThought = async (id) => {
    Alert.alert(
      'Delete Thought',
      'Are you sure you want to delete this?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const updated = thoughts.filter((t) => t.id !== id);
            setThoughts(updated);
            await AsyncStorage.setItem('thoughts', JSON.stringify(updated));
          },
        },
      ]
    );
  };

  const startEdit = (thought) => {
    setEditingThought(thought);
    setEditText(thought.text);
  };

  const saveEdit = async () => {
    if (!editText.trim()) return;
    
    const updated = thoughts.map((t) =>
      t.id === editingThought.id ? { ...t, text: editText } : t
    );
    setThoughts(updated);
    await AsyncStorage.setItem('thoughts', JSON.stringify(updated));
    setEditingThought(null);
    setEditText('');
  };

  const cancelEdit = () => {
    setEditingThought(null);
    setEditText('');
  };

  const formatDateHeader = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const thoughtDate = new Date(date);
    thoughtDate.setHours(0, 0, 0, 0);
    
    const diffTime = today - thoughtDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays <= 7) return date.toLocaleDateString('en-US', { weekday: 'long' });
    
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric',
      year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
    });
  };

  const getThoughtCountForDate = (date) => {
    return markedDates[date]?.count || 0;
  };

  return (
    <LinearGradient
      colors={['#EBD9C5', '#A8C5C5']}
      locations={[0, 1]}
      style={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Your Archive</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Calendar */}
        <View style={styles.calendarContainer}>
          <Calendar
            current={selectedDate || new Date().toISOString().split('T')[0]}
            onDayPress={onDayPress}
            markedDates={markedDates}
            theme={{
              calendarBackground: 'rgba(255, 255, 255, 0.8)',
              textSectionTitleColor: '#8A7055',
              selectedDayBackgroundColor: '#A8C5C5',
              selectedDayTextColor: '#FFFFFF',
              todayTextColor: '#B89968',
              dayTextColor: '#6B5B47',
              textDisabledColor: '#D1C4B0',
              dotColor: '#B89968',
              selectedDotColor: '#FFFFFF',
              arrowColor: '#8A7055',
              monthTextColor: '#6B5B47',
              textDayFontFamily: 'Poppins-Regular',
              textMonthFontFamily: 'Poppins-SemiBold',
              textDayHeaderFontFamily: 'Poppins-Regular',
              textDayFontSize: 14,
              textMonthFontSize: 16,
              textDayHeaderFontSize: 12,
            }}
            markingType={'simple'}
            style={styles.calendar}
          />
        </View>

        {/* Date Header with Count */}
        {selectedDate && (
          <View style={styles.dateHeaderContainer}>
            <Text style={styles.dateHeaderText}>
              {formatDateHeader(selectedDate)}
            </Text>
            {getThoughtCountForDate(selectedDate) > 0 && (
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {getThoughtCountForDate(selectedDate)}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Thoughts List */}
        {selectedDayThoughts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📝</Text>
            <Text style={styles.emptyText}>No thoughts on this day</Text>
            <Text style={styles.emptySubtext}>Tap a date with a dot to see your thoughts</Text>
          </View>
        ) : (
          selectedDayThoughts.map((thought) => (
            <View key={thought.id} style={styles.thoughtCard}>
              {editingThought?.id === thought.id ? (
                // Edit Mode
                <View>
                  <TextInput
                    style={styles.editInput}
                    value={editText}
                    onChangeText={setEditText}
                    multiline
                    autoFocus
                    placeholder="Edit your thought..."
                    placeholderTextColor="#A39A90"
                  />
                  <View style={styles.editActions}>
                    <TouchableOpacity onPress={saveEdit} style={styles.saveButton}>
                      <Text style={styles.saveButtonText}>Save</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={cancelEdit} style={styles.cancelButton}>
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                // View Mode
                <>
                  <Text style={styles.thoughtText}>{thought.text}</Text>
                  <View style={styles.thoughtFooter}>
                    <Text style={styles.thoughtTime}>
                      {new Date(thought.timestamp).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </Text>
                    <View style={styles.actions}>
                      <TouchableOpacity 
                        onPress={() => startEdit(thought)} 
                        style={styles.actionButton}
                      >
                        <Text style={styles.actionButtonText}>Edit</Text>
                      </TouchableOpacity>
                      <View style={styles.actionDivider} />
                      <TouchableOpacity 
                        onPress={() => deleteThought(thought.id)} 
                        style={styles.actionButton}
                      >
                        <Text style={[styles.actionButtonText, styles.deleteButtonText]}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    left: 24,
    top: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  backText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    color: '#8A7055',
    fontWeight: '500',
  },
  title: {
    fontFamily: 'Poppins-Light',
    fontSize: 24,
    color: '#6B5B47',
    fontWeight: '300',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  calendarContainer: {
    marginBottom: 24,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  calendar: {
    borderRadius: 16,
  },
  dateHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  dateHeaderText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 20,
    color: '#6B5B47',
    fontWeight: '600',
  },
  countBadge: {
    backgroundColor: '#B89968',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countBadgeText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 16,
    color: '#8A7055',
    marginBottom: 8,
  },
  emptySubtext: {
    fontFamily: 'Poppins-Light',
    fontSize: 14,
    color: '#A39A90',
    textAlign: 'center',
  },
  thoughtCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  thoughtText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 15,
    color: '#5A5148',
    lineHeight: 22,
    marginBottom: 12,
  },
  thoughtFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  thoughtTime: {
    fontFamily: 'Poppins-Light',
    fontSize: 12,
    color: '#A39A90',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  actionButtonText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
    color: '#8A7055',
    fontWeight: '500',
  },
  deleteButtonText: {
    color: '#C85450',
  },
  actionDivider: {
    width: 1,
    height: 14,
    backgroundColor: '#D1C4B0',
  },
  editInput: {
    fontFamily: 'Poppins-Regular',
    fontSize: 15,
    color: '#5A5148',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A8C5C5',
    padding: 14,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  editActions: {
    flexDirection: 'row',
    gap: 10,
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#A8C5C5',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveButtonText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: 'rgba(138, 129, 119, 0.2)',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: '#8A7055',
    fontWeight: '500',
  },
});