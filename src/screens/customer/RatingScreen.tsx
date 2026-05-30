/**
 * Ukadiriaji baada ya safari — hitimisho la mteja.
 */
import React, {useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Header} from '../../components/Header';
import {InputField} from '../../components/InputField';
import {CustomButton} from '../../components/CustomButton';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import type {CustomerStackParamList} from '../../navigation/CustomerNavigator';

type Props = NativeStackScreenProps<CustomerStackParamList, 'Rating'>;

export const RatingScreen: React.FC<Props> = ({navigation}) => {
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    setSubmitted(true);
    setTimeout(() => {
      navigation.reset({index: 0, routes: [{name: 'Home'}]});
    }, 1200);
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <Header title={STRINGS.rating} showLogo={false} />
      <View style={[globalStyles.screenPadding, styles.body]}>
        {submitted ? (
          <View style={styles.successCard}>
            <Text style={styles.successEmoji}>🎉</Text>
            <Text style={styles.successTitle}>{STRINGS.thankYou}</Text>
            <Text style={styles.successSub}>Ukadiriaji wako umehifadhiwa.</Text>
          </View>
        ) : (
          <>
            <Text style={styles.prompt}>Ungeukadiriaje huduma ya safari?</Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map(n => (
                <TouchableOpacity
                  key={n}
                  onPress={() => setStars(n)}
                  accessibilityLabel={`Nyota ${n}`}>
                  <Text style={[styles.star, n <= stars && styles.starActive]}>
                    {n <= stars ? '★' : '☆'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <InputField
              label={STRINGS.comment}
              value={comment}
              onChangeText={setComment}
              multiline
            />
            <CustomButton
              title={STRINGS.submitRating}
              onPress={handleSubmit}
              style={styles.submitBtn}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  body: {flex: 1, justifyContent: 'center'},
  prompt: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: theme.spacing.md,
  },
  stars: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: theme.spacing.xl,
    gap: 10,
  },
  star: {
    fontSize: 40,
    color: COLORS.border,
  },
  starActive: {color: '#F59E0B'},
  submitBtn: {borderRadius: theme.borderRadius.lg},
  successCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    borderTopWidth: 4,
    borderTopColor: COLORS.secondary,
    ...theme.shadow.card,
  },
  successEmoji: {fontSize: 48, marginBottom: 12},
  successTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
  },
  successSub: {
    marginTop: 8,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
});
