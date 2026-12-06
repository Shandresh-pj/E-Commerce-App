import { connect } from 'react-redux';
import Component from './Component';

const mapStateToProps = (state: any) => {
  const { isLoggedIn } = state.auth;
  const { message } = state.messages;
  return {
    isLoggedIn,
    message,
  };
};

const mapDispatchToProps = (dispatch: any) => ({
  dispatch,
});

const splashContainer = connect(mapStateToProps, mapDispatchToProps)(Component);
export default splashContainer;
