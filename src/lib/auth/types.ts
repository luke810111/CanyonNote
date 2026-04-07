export type AuthActionState = {
  error: string | null;
  sent?: boolean;
};

export const initialAuthActionState: AuthActionState = {
  error: null,
  sent: false,
};
