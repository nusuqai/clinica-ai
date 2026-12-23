import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, FormInput, Icon, Logo, Text } from '@/components/shared/ui';
import devPreviewSession from '@/utils/devPreviewSession';
import { getHomeRoute } from '@/utils/permissions';
import useLoginForm from '../../hooks/useLoginForm';
import styles from './styles';

/** Staff sign-in. Accounts are created by the clinic admin (no sign-up). */
const Login = () => {
  const router = useRouter();
  const { control, submit, isLoading } = useLoginForm();

  const preview = async (role: 'ADMIN' | 'DOCTOR') => {
    const user = await devPreviewSession(role);
    if (user) router.replace(getHomeRoute(user));
  };

  return (
    <ScreenWrapper showHeader={false} paddingSize="sm" isScrollable>
      <View style={styles.container}>
        <View style={styles.header}>
          <Logo width={96} height={96} />
          <Text variant="H1" isCentered>
            LOGIN_TITLE
          </Text>
          <Text variant="md" color="body" isCentered>
            LOGIN_SUBTITLE
          </Text>
        </View>

        <View style={styles.formCard}>
          <FormInput
            control={control}
            name="email"
            label="EMAIL"
            placeholder="EMAIL_PLACEHOLDER"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="username"
            prefix={<Icon name="mail" size={18} color="caption" />}
            rules={{ required: 'FIELD_REQUIRED' }}
          />
          <FormInput
            control={control}
            name="password"
            label="PASSWORD"
            placeholder="PASSWORD_PLACEHOLDER"
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            prefix={<Icon name="lock" size={18} color="caption" />}
            rules={{ required: 'FIELD_REQUIRED' }}
            onSubmitEditing={() => submit()}
            returnKeyType="go"
          />
          <TouchableOpacity
            style={styles.forgot}
            onPress={() => router.push('/(auth)/forgotPassword')}
            hitSlop={8}
          >
            <Text size={13} fontFamily="font600" color="primary">
              FORGOT_PASSWORD
            </Text>
          </TouchableOpacity>
          <Button title="SIGN_IN" onPress={() => submit()} isLoading={isLoading} />
        </View>

        <Text variant="sm" color="caption" isCentered>
          LOGIN_STAFF_ONLY_HINT
        </Text>

        {/* DEV ONLY: review the UI before the API exists. Removed at integration. */}
        {__DEV__ && (
          <View style={styles.devPreview}>
            <Text variant="xsm" color="caption" isCentered>
              DEV_PREVIEW_LABEL
            </Text>
            <View style={styles.devButtons}>
              <Button
                title="DEV_PREVIEW_ADMIN"
                size="sm"
                variant="ghost"
                isFullWidth
                onPress={() => preview('ADMIN')}
              />
              <Button
                title="DEV_PREVIEW_DOCTOR"
                size="sm"
                variant="ghost"
                isFullWidth
                onPress={() => preview('DOCTOR')}
              />
            </View>
          </View>
        )}
      </View>
    </ScreenWrapper>
  );
};

export default Login;
