import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { getMyFeedback, submitFeedback } from '../services/feedbackService';
import ScreenHeader from '../components/ScreenHeader';
import InputField from '../components/InputField';
import Button from '../components/Button';
import { validateFeedbackForm } from '../utils/validation';
import { formatHistoryDate } from '../utils/format';
import { COLORS, FEEDBACK_TYPES, RADIUS, SHADOWS } from '../constants/theme';

export default function FeedbackScreen() {
  const { token, handleUnauthorized } = useAuth();
  const params = useLocalSearchParams();

  const [type, setType] = useState(
    params.defaultType ? String(params.defaultType) : 'suggestion'
  );
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState([]);
  const [loadingList, setLoadingList] = useState(false);

  const loadFeedback = useCallback(async () => {
    if (!token) return;
    setLoadingList(true);
    try {
      const res = await getMyFeedback(token);
      setHistory(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // Quietly handle secondary history fetch failure
    } finally {
      setLoadingList(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadFeedback();
    }, [loadFeedback])
  );

  const handleSubmit = async () => {
    const errs = validateFeedbackForm({ type, subject, message });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await submitFeedback(token, {
        type,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject('');
      setMessage('');
      Alert.alert(
        'Thank You!',
        'Your feedback has been sent to the FoodScan team.'
      );
      loadFeedback();
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      Alert.alert('Error', err?.message || 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const getTypeLabel = (key) =>
    FEEDBACK_TYPES.find((f) => f.key === key)?.label || key;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="Feedback & Support" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Send Feedback</Text>
            <Text style={styles.cardSub}>
              Report wrong food recognition, nutrition corrections, bugs, or
              share ideas.
            </Text>

            <View style={styles.typeWrap}>
              {FEEDBACK_TYPES.map((item) => {
                const active = type === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setType(item.key)}
                    style={[styles.typeChip, active && styles.typeChipActive]}
                  >
                    <Text
                      style={[
                        styles.typeText,
                        active && styles.typeTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <InputField
              label="Subject"
              value={subject}
              onChangeText={(text) => {
                setSubject(text);
                if (errors.subject) setErrors((e) => ({ ...e, subject: undefined }));
              }}
              placeholder="Brief summary"
              icon="create-outline"
              error={errors.subject}
            />

            <InputField
              label="Message"
              value={message}
              onChangeText={(text) => {
                setMessage(text);
                if (errors.message) setErrors((e) => ({ ...e, message: undefined }));
              }}
              placeholder="Share details so we can help or improve..."
              icon="chatbubble-outline"
              multiline
              numberOfLines={4}
              error={errors.message}
            />

            <Button
              title="Submit Feedback"
              icon="send-outline"
              loading={submitting}
              onPress={handleSubmit}
            />
          </View>

          <Text style={styles.sectionTitle}>
            Previous Submissions {!loadingList ? `(${history.length})` : ''}
          </Text>

          {history.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons
                name="chatbox-outline"
                size={24}
                color={COLORS.textSubtle}
              />
              <Text style={styles.emptyText}>No feedback submitted yet.</Text>
            </View>
          ) : (
            history.map((item) => (
              <View key={item._id} style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <View style={styles.historyBadge}>
                    <Text style={styles.historyBadgeText}>
                      {getTypeLabel(item.type)}
                    </Text>
                  </View>
                  <Text style={styles.historyStatus}>
                    {item.status || 'submitted'}
                  </Text>
                </View>
                <Text style={styles.historySubject}>{item.subject}</Text>
                <Text style={styles.historyMsg}>{item.message}</Text>
                <Text style={styles.historyDate}>
                  {formatHistoryDate(item.createdAt)}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 18,
    paddingBottom: 34,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardSub: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 19,
  },
  typeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 14,
  },
  typeChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  typeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  typeTextActive: {
    color: COLORS.white,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 22,
    marginBottom: 10,
  },
  emptyBox: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
  },
  historyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  historyBadge: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  historyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  historyStatus: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    textTransform: 'capitalize',
  },
  historySubject: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  historyMsg: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 3,
    lineHeight: 19,
  },
  historyDate: {
    fontSize: 11,
    color: COLORS.textSubtle,
    marginTop: 8,
  },
});
