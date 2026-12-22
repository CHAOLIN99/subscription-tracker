import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export type Loaded<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

// Reloads whenever the screen regains focus, so edits made on another screen show up.
export function useFocusLoad<T>(load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<Loaded<T>>({ status: 'loading' });
  useFocusEffect(
    useCallback(() => {
      let current = true;
      load().then(
        (data) => {
          if (current) setState({ status: 'ready', data });
        },
        (e: unknown) => {
          if (current) {
            setState({
              status: 'error',
              message: e instanceof Error ? e.message : String(e),
            });
          }
        },
      );
      return () => {
        current = false;
      };
    }, [load]),
  );
  return state;
}
