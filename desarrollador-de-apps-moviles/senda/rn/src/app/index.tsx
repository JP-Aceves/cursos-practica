import { router } from 'expo-router';
import { ListaRutas } from '../componentes/ListaRutas';

export default function Inicio() {
  return <ListaRutas onAbrir={(id) => router.push(`/ruta/${id}`)} />;
}
