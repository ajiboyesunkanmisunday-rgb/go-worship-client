// Names the account on the first sign-in password screen. Kept in session
// storage so that the address never appears in the page URL.
const KEY = 'activation-account';

export const rememberActivationAccount = (account: string) =>
  sessionStorage.setItem(KEY, account);

export const activationAccount = () => sessionStorage.getItem(KEY);
