import AsyncStorage from '@react-native-async-storage/async-storage';
import restoreSession from '../restoreSession';
import { clearSecureStorage, getSecureItem } from '@/utils/secureStorage';

const mockDispatch = jest.fn();
jest.mock('@/redux', () => ({
  __esModule: true,
  default: { dispatch: (a: unknown) => mockDispatch(a) },
}));
jest.mock('@/redux/authReducer', () => ({
  login: (token: string) => ({ type: 'login', payload: token }),
  setUserInfo: (user: unknown) => ({ type: 'setUserInfo', payload: user }),
}));
jest.mock('@/utils/secureStorage', () => ({
  getSecureItem: jest.fn(),
  clearSecureStorage: jest.fn(),
}));

const mockedGet = getSecureItem as jest.Mock;
const mockedClear = clearSecureStorage as jest.Mock;

describe('restoreSession', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it('clears leftover secure data when remember_me is missing (fresh install)', async () => {
    expect(await restoreSession()).toBeNull();
    expect(mockedClear).toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('returns null when the token or user is missing', async () => {
    await AsyncStorage.setItem('remember_me', 'true');
    mockedGet.mockResolvedValue(null);
    expect(await restoreSession()).toBeNull();
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('restores the stored user and token', async () => {
    await AsyncStorage.setItem('remember_me', 'true');
    const user = { id: 'u1', role: 'ADMIN' };
    mockedGet.mockImplementation((key: string) =>
      Promise.resolve(key === 'token' ? 'abc' : JSON.stringify(user))
    );
    expect(await restoreSession()).toEqual(user);
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'setUserInfo', payload: user });
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'login', payload: 'abc' });
  });

  it('clears storage when the stored user is corrupt', async () => {
    await AsyncStorage.setItem('remember_me', 'true');
    mockedGet.mockImplementation((key: string) =>
      Promise.resolve(key === 'token' ? 'abc' : '{bad')
    );
    expect(await restoreSession()).toBeNull();
    expect(mockedClear).toHaveBeenCalled();
  });
});
