import {
  REGISTER_SUCCESS,
  REGISTER_FAIL,
  LOGIN_SUCCESS,
  LOGIN_FAIL,
  LOGOUT,
  SET_MESSAGE,
} from '../constants/types';
import { Dispatch } from 'redux';
import AuthService from '../../services/auth.service';
import {
  extractAuthPayload,
  persistCustomerSession,
} from '../../services/customerSession';
import { setData } from './otherData.action';
import { initalStateAsync } from '../reducers/auth';

export const logout = () => async (dispatch: Dispatch) => {
  await AuthService.manualLogout();
  dispatch({ type: LOGOUT });
};

export const loadUser = () => (dispatch: Dispatch) => {
  return initalStateAsync(dispatch, null);
};

export const registerAction =
  (data: {
    name: string;
    email: string;
    password: string;
    mobilenumber: string;
  }) =>
  (dispatch: Dispatch) => {
    (dispatch as any)(setData(true, 'formSubmitted'));
    return AuthService.register(data).then(
      async (response: any) => {
        const extracted = extractAuthPayload(response, data.email);
        if (extracted.accessToken || (extracted.user && extracted.registered)) {
          const userData = await persistCustomerSession({
            user: extracted.user,
            accessToken: extracted.accessToken,
            refreshToken: extracted.refreshToken,
            fallbackEmail: data.email,
          });
          dispatch({ type: LOGIN_SUCCESS, payload: { user: userData } });
          dispatch({
            type: SET_MESSAGE,
            payload: {
              message: extracted.message || 'Registration successful!',
              variant: 'success',
            },
          });
        } else {
          dispatch({ type: REGISTER_SUCCESS });
          dispatch({
            type: SET_MESSAGE,
            payload: {
              message: extracted.message || 'Registration successful',
              variant: 'success',
            },
          });
        }
        (dispatch as any)(setData(false, 'formSubmitted'));
        return Promise.resolve(response);
      },
      (error: any) => {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          'Registration failed';
        dispatch({ type: REGISTER_FAIL });
        dispatch({
          type: SET_MESSAGE,
          payload: { message, variant: 'danger' },
        });
        (dispatch as any)(setData(false, 'formSubmitted'));
        return Promise.reject(error);
      },
    );
  };

export const signupAction = (data: any) => (dispatch: Dispatch) => {
  (dispatch as any)(setData(true, 'formSubmitted'));
  return AuthService.signup(data).then(
    (response: any) => {
      dispatch({ type: REGISTER_SUCCESS });
      dispatch({
        type: SET_MESSAGE,
        payload: {
          message: response.data?.message || 'Registration successful',
          variant: 'success',
        },
      });
      (dispatch as any)(setData(false, 'formSubmitted'));
      return Promise.resolve(response);
    },
    (error: any) => {
      const message =
        error.response?.data?.message || error.message || error.toString();
      dispatch({ type: REGISTER_FAIL });
      dispatch({ type: SET_MESSAGE, payload: { message, variant: 'danger' } });
      (dispatch as any)(setData(false, 'formSubmitted'));
      return Promise.reject(error);
    },
  );
};

export const loginAction = (data: any) => (dispatch: Dispatch) => {
  (dispatch as any)(setData(true, 'formSubmitted'));
  return AuthService.loginNew(data).then(
    async (response: any) => {
      const extracted = extractAuthPayload(response, data?.email);
      if (extracted.user && (extracted.accessToken || extracted.registered)) {
        const userData = await persistCustomerSession({
          user: extracted.user,
          accessToken: extracted.accessToken,
          refreshToken: extracted.refreshToken,
          fallbackEmail: data?.email,
        });
        dispatch({ type: LOGIN_SUCCESS, payload: { user: userData } });
        dispatch({
          type: SET_MESSAGE,
          payload: {
            message: extracted.message || 'Login successful',
            variant: 'success',
          },
        });
      } else {
        dispatch({ type: LOGIN_FAIL });
        dispatch({
          type: SET_MESSAGE,
          payload: {
            message: extracted.message || 'Invalid login response',
            variant: 'danger',
          },
        });
      }
      (dispatch as any)(setData(false, 'formSubmitted'));
      return Promise.resolve(response);
    },
    (error: any) => {
      const message =
        error?.response?.data?.message || error?.message || 'Login failed';
      dispatch({ type: LOGIN_FAIL });
      dispatch({
        type: SET_MESSAGE,
        payload: { message, variant: 'danger' },
      });
      (dispatch as any)(setData(false, 'formSubmitted'));
      return Promise.reject(error);
    },
  );
};

export const sendOtpAction = (email: string) => (dispatch: Dispatch) => {
  (dispatch as any)(setData(true, 'formSubmitted'));
  const timeoutGuard = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Network timeout')), 20000),
  );
  return Promise.race([AuthService.sendOtp(email), timeoutGuard]).then(
    (response: any) => {
      dispatch({
        type: SET_MESSAGE,
        payload: {
          message: response.data?.message || 'OTP sent successfully',
          variant: 'success',
        },
      });
      (dispatch as any)(setData(false, 'formSubmitted'));
      return Promise.resolve(response);
    },
    (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to send OTP';
      dispatch({
        type: SET_MESSAGE,
        payload: { message, variant: 'danger' },
      });
      (dispatch as any)(setData(false, 'formSubmitted'));
      return Promise.reject(error);
    },
  );
};

export const verifyOtpAction =
  (email: string, _otp: string) => (dispatch: Dispatch) => {
    (dispatch as any)(setData(true, 'formSubmitted'));
    const timeoutGuard = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Network timeout')), 20000),
    );
    return Promise.race([
      AuthService.verifyOtp(email, _otp),
      timeoutGuard,
    ]).then(
      async (response: any) => {
        const extracted = extractAuthPayload(response, email);
        if (extracted.user && (extracted.accessToken || extracted.registered)) {
          const userData = await persistCustomerSession({
            user: extracted.user,
            accessToken: extracted.accessToken,
            refreshToken: extracted.refreshToken,
            fallbackEmail: email,
          });
          dispatch({ type: LOGIN_SUCCESS, payload: { user: userData } });
          dispatch({
            type: SET_MESSAGE,
            payload: {
              message: extracted.message || 'Login successful',
              variant: 'success',
            },
          });
        } else {
          dispatch({
            type: SET_MESSAGE,
            payload: {
              message: extracted.message || 'Something went wrong',
              variant: 'danger',
            },
          });
        }
        (dispatch as any)(setData(false, 'formSubmitted'));
        return Promise.resolve(response);
      },
      (error: any) => {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          'OTP verification failed';
        dispatch({
          type: SET_MESSAGE,
          payload: { message, variant: 'danger' },
        });
        (dispatch as any)(setData(false, 'formSubmitted'));
        return Promise.reject(error);
      },
    );
  };

export const googleLoginAction =
  (email = 'googleuser@gmail.com', name = 'Google User') =>
  (dispatch: Dispatch) => {
    (dispatch as any)(setData(true, 'formSubmitted'));
    const timeoutGuard = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Network timeout')), 20000),
    );
    return Promise.race([
      AuthService.googleLogin({ email, name }),
      timeoutGuard,
    ]).then(
      async (response: any) => {
        const extracted = extractAuthPayload(response, email);
        if (extracted.user && (extracted.accessToken || extracted.registered)) {
          const userData = await persistCustomerSession({
            user: extracted.user,
            accessToken: extracted.accessToken,
            refreshToken: extracted.refreshToken,
            fallbackEmail: email,
          });
          dispatch({ type: LOGIN_SUCCESS, payload: { user: userData } });
          dispatch({
            type: SET_MESSAGE,
            payload: {
              message: extracted.message || 'Google Sign-In successful!',
              variant: 'success',
            },
          });
        } else {
          dispatch({
            type: SET_MESSAGE,
            payload: {
              message: extracted.message || 'Google authentication failed',
              variant: 'danger',
            },
          });
        }
        (dispatch as any)(setData(false, 'formSubmitted'));
        return Promise.resolve(response);
      },
      (error: any) => {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          'Google sign-in failed';
        dispatch({
          type: SET_MESSAGE,
          payload: { message, variant: 'danger' },
        });
        (dispatch as any)(setData(false, 'formSubmitted'));
        return Promise.reject(error);
      },
    );
  };
