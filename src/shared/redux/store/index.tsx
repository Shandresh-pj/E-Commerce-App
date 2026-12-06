import { configureStore } from '@reduxjs/toolkit';
import { initalStateAsync } from '../reducers/auth';
import combineReducers from '../reducers';

let middlewares: any = [];

const store = configureStore({
  reducer: combineReducers,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      immutableCheck: false, // Disable immutability checks
      serializableCheck: true,
    }).concat(middlewares),
});

store.dispatch(initalStateAsync);

export type AppDispatch = typeof store.dispatch;
export type AppGetState = typeof store.getState;
export default store;
