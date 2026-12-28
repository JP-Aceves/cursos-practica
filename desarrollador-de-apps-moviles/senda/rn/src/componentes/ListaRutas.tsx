import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRutas } from '../datos/repositorio';
import { comoHoras, comoKm, minutos, type Dificultad, type Ruta } from '../datos/ruta';

const FILTROS: { valor: Dificultad | null; texto: string }[] = [
  { valor: null, texto: 'Todas' },
  { valor: 'facil', texto: 'Fácil' },
  { valor: 'media', texto: 'Media' },
  { valor: 'dura', texto: 'Dura' },
];

export function ListaRutas({ onAbrir }: { onAbrir: (id: number) => void }) {
  const estado = useRutas();
  const [filtro, setFiltro] = useState<Dificultad | null>(null);

  if (estado.tipo === 'cargando') return <ActivityIndicator accessibilityLabel="Cargando rutas" />;
  if (estado.tipo === 'fallo') return <Text style={s.fallo}>{estado.mensaje}</Text>;

  const visibles = estado.rutas.filter((r) => filtro === null || r.dificultad === filtro);
  return (
    <View style={s.pantalla}>
      <View style={s.filtros}>
        {FILTROS.map((f) => (
          <Pressable
            key={f.texto}
            accessibilityRole="button"
            accessibilityState={{ selected: filtro === f.valor }}
            onPress={() => setFiltro(f.valor)}
            style={[s.filtro, filtro === f.valor && s.elegido]}
          >
            <Text style={filtro === f.valor && s.textoElegido}>{f.texto}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={visibles}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item }) => <Fila ruta={item} onAbrir={onAbrir} />}
      />
    </View>
  );
}

function Fila({ ruta, onAbrir }: { ruta: Ruta; onAbrir: (id: number) => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => onAbrir(ruta.id)} style={s.fila}>
      <Text style={s.nombre}>{ruta.nombre}</Text>
      <Text>{`${comoKm(ruta.km)} · ${comoHoras(minutos(ruta))}`}</Text>
      {ruta.aviso && <Text style={s.aviso}>{ruta.aviso}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, padding: 16 },
  filtros: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  filtro: { minHeight: 48, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 24, borderWidth: 1, borderColor: '#767676' },
  elegido: { backgroundColor: '#1f5f3f', borderColor: '#1f5f3f' },
  textoElegido: { color: '#ffffff' },
  fila: { paddingVertical: 14, borderBottomWidth: 1, borderColor: '#dddddd', gap: 2 },
  nombre: { fontSize: 17, fontWeight: '600' },
  aviso: { color: '#a03000' },
  fallo: { padding: 24, fontSize: 17 },
});
