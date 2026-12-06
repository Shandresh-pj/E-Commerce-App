import { connect } from 'react-redux';
import Component from './Myorders';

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

const myordersContainer = connect(
  mapStateToProps,
  mapDispatchToProps,
)(Component);
export default myordersContainer;
