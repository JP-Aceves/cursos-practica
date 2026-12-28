import { fireEvent, render, screen } from '@testing-library/react-native';
import { ListaRutas } from '../componentes/ListaRutas';
import { ProveedorRepositorio, type Repositorio } from '../datos/repositorio';
import { RUTAS } from '../datos/ruta';

const con = async (repo: Repositorio, onAbrir = jest.fn()) => {
  await render(<ProveedorRepositorio value={repo}><ListaRutas onAbrir={onAbrir} /></ProveedorRepositorio>);
  return onAbrir;
};

test('enseña las rutas y abre la que pulsas', async () => {
  const onAbrir = await con({ rutas: async () => RUTAS });
  await fireEvent.press(await screen.findByRole('button', { name: /Laguna Negra/ }));
  expect(onAbrir).toHaveBeenCalledWith(1);
});

test('el filtro deja solo las duras', async () => {
  await con({ rutas: async () => RUTAS });
  await fireEvent.press(await screen.findByRole('button', { name: 'Dura' }));
  expect(screen.queryByText('Laguna Negra')).toBeNull();
  expect(screen.getByText('Cresta del Alba')).toBeTruthy();
});

test('si falla la carga, lo dice', async () => {
  await con({ rutas: async () => { throw new Error('sin red'); } });
  expect(await screen.findByText('No se han podido cargar las rutas')).toBeTruthy();
});
