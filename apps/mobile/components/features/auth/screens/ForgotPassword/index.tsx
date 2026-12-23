import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { useForgotPasswordMutation } from '@/apis/services/auth';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, FormInput, Icon, IconButton, Text } from '@/components/shared/ui';
import styles from './styles';

/** Requests a password-reset email. */
export default function ForgotPassword() {
  const router = useRouter();
  const [isSent, setIsSent] = useState(false);
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
  const { control, handleSubmit } = useForm({ defaultValues: { email: '' } });

  const submit = handleSubmit(async ({ email }) => {
    try {
      await forgotPassword({ email: email.trim() }).unwrap();
      setIsSent(true);
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return (
    <ScreenWrapper showHeader={false} paddingSize="sm" isScrollable>
      <View style={styles.container}>
        <IconButton
          icon="chevronLeft"
          isDirectional
          onPress={router.back}
          accessibilityLabel="BACK"
        />
        <View style={styles.header}>
          <View style={styles.iconChip}>
            <Icon name={isSent ? 'mail' : 'keyRound'} size={26} color="action" />
          </View>
          <Text variant="H2">{isSent ? 'RESET_LINK_SENT_TITLE' : 'FORGOT_PASSWORD_TITLE'}</Text>
          <Text variant="md" color="body">
            {isSent ? 'RESET_LINK_SENT_SUBTITLE' : 'FORGOT_PASSWORD_SUBTITLE'}
          </Text>
        </View>
        {isSent ? (
          <Button title="BACK_TO_LOGIN" onPress={() => router.replace('/(auth)/login')} />
        ) : (
          <View style={styles.form}>
            <FormInput
              control={control}
              name="email"
              label="EMAIL"
              placeholder="EMAIL_PLACEHOLDER"
              keyboardType="email-address"
              prefix={<Icon name="mail" size={18} color="caption" />}
              rules={{ required: 'FIELD_REQUIRED' }}
            />
            <Button title="SEND_RESET_LINK" onPress={() => submit()} isLoading={isLoading} />
          </View>
        )}
      </View>
    </ScreenWrapper>
  );
}
