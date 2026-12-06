import { connect } from 'react-redux';
import Component from './Home';

const mapStateToProps = (state: any) => {
  const { isLoggedIn, user } = state.auth;
  const { messages, otherData } = state;
  return {
    isLoggedIn,
    user,
    messages,
    otherData,
  };
};

const mapDispatchToProps = (dispatch: any) => ({
  dispatch,
});

const homeContainer = connect(mapStateToProps, mapDispatchToProps)(Component);
export default homeContainer;
