import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { avisoDeBateria, useBateria } from '../../datos/bateria';
import { useRutas } from '../../datos/repositorio';
import { comoHoras, comoKm, minutos } from '../../datos/ruta';

export default function Ficha() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const estado = useRutas();
  const nivel = useBateria();
  if (estado.tipo !== 'lista') return null;
  const ruta = estado.rutas.find((r) => String(r.id) === id);
  if (!ruta) return <Text style={s.texto}>Ruta no encontrada</Text>;
  return (
    <View style={s.pantalla}>
      <Text accessibilityRole="header" style={s.titulo}>{ruta.nombre}</Text>
      <Text style={s.texto}>{`${comoKm(ruta.km)}, ${ruta.desnivel} m de subida, ${comoHoras(minutos(ruta))}`}</Text>
      {[ruta.aviso, avisoDeBateria(ruta, nivel)].map((a) => a && <Text key={a} style={s.aviso}>{a}</Text>)}
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: 20, gap: 10 },
  titulo: { fontSize: 26, fontWeight: '700' },
  texto: { fontSize: 17 },
  aviso: { fontSize: 17, color: '#a03000' },
});
