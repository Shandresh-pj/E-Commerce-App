import { connect } from 'react-redux';
import Component from './PlaceOrder';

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

const placeOrderContainer = connect(
  mapStateToProps,
  mapDispatchToProps,
)(Component);
export default placeOrderContainer;
