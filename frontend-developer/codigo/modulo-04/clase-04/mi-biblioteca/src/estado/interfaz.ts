import { create } from 'zustand';

type EstadoInterfaz = {
  compacto: boolean;
  alternarCompacto: () => void;
};

export const useInterfaz = create<EstadoInterfaz>()((set) => ({
  compacto: false,
  alternarCompacto: () => set((s) => ({ compacto: !s.compacto })),
}));
