import auth from './auth';
import message from './message';
import otherData from './otherData';

const combineReducers = {
  auth,
  messages: message,
  otherData,
};

export default combineReducers;
