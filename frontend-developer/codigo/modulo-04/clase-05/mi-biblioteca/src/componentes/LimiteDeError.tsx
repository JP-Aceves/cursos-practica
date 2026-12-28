import { Component, type ReactNode } from 'react';

type Props = { children: ReactNode; respaldo: ReactNode };
type Estado = { hayError: boolean };

// Un límite de error debe ser una clase: React no tiene todavía el equivalente en función.
export class LimiteDeError extends Component<Props, Estado> {
  state: Estado = { hayError: false };

  static getDerivedStateFromError(): Estado {
    return { hayError: true };
  }

  render() {
    return this.state.hayError ? this.props.respaldo : this.props.children;
  }
}
