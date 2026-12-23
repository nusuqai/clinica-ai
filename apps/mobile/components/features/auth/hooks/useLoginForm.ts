import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { useLoginMutation } from '@/apis/services/auth';
import loginHandler from '@/utils/loginHandler';
import { getHomeRoute } from '@/utils/permissions';

export interface LoginFormValues {
  email: string;
  password: string;
}

/** Login: submits credentials, stores the session, routes to the role's home. */
export default function useLoginForm() {
  const router = useRouter();
  const [login, { isLoading }] = useLoginMutation();
  const { control, handleSubmit } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async ({ email, password }) => {
    try {
      const result = await login({ email: email.trim(), password }).unwrap();
      await loginHandler({
        token: result.accessToken,
        refreshToken: result.refreshToken,
        userInfo: result.user,
      });
      router.replace(getHomeRoute(result.user));
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return { control, submit, isLoading };
}
