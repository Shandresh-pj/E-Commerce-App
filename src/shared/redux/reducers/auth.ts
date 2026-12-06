import {
  REGISTER_SUCCESS,
  REGISTER_FAIL,
  LOGIN_SUCCESS,
  LOGIN_FAIL,
  LOGOUT,
} from '../constants/types';

import { getAsyncData } from '../../utils/storage';

const initialState = { isLoggedIn: false, user: null };

export default function authReducers(state = initialState, action: any) {
  const { type, payload } = action;

  switch (type) {
    case REGISTER_SUCCESS:
      return {
        ...state,
        isLoggedIn: false,
      };
    case REGISTER_FAIL:
      return {
        ...state,
        isLoggedIn: false,
      };
    case LOGIN_SUCCESS:
      return {
        ...state,
        isLoggedIn: true,
        user: payload?.user ?? null,
      };
    case LOGIN_FAIL:
      return {
        ...state,
        isLoggedIn: false,
        user: null,
      };
    case LOGOUT:
      return {
        ...state,
        isLoggedIn: false,
        user: null,
      };
    default:
      return state;
  }
}

export async function initalStateAsync(dispatch: any, _getState?: any) {
  const storedUser = await getAsyncData('user');
  dispatch({
    type:
      storedUser && Object.keys(storedUser).length > 0 ? LOGIN_SUCCESS : LOGOUT,
    payload: { user: storedUser ?? null },
  });
}
