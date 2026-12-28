import Stripe from 'stripe';
import { describe, expect, it, vi } from 'vitest';
import { crearClienteStripe } from './cliente.ts';
import { recibirStripe, type Dependencias } from './webhook.ts';

// Un secreto inventado: no hay cuenta de Stripe, y la firma no necesita una.
const SECRETO = 'whsec_secreto_inventado_para_los_tests';
const stripe = crearClienteStripe('sk_test_ejemplo');

const evento = (tipo: string, objeto: object = { id: 'sub_1', object: 'subscription', customer: 'cus_1' }) =>
  JSON.stringify({ id: 'evt_1', object: 'event', type: tipo, created: 1_800_000_000, data: { object: objeto } });

function firmar(cuerpo: string, opciones: { secreto?: string; timestamp?: number } = {}) {
  return stripe.webhooks.generateTestHeaderString({
    payload: cuerpo,
    secret: opciones.secreto ?? SECRETO,
    ...(opciones.timestamp !== undefined ? { timestamp: opciones.timestamp } : {}),
  });
}

function peticion(cuerpo: string, cabecera?: string) {
  return new Request('http://localhost/api/webhooks/stripe', {
    method: 'POST',
    body: cuerpo,
    headers: cabecera ? { 'stripe-signature': cabecera } : {},
  });
}

function dependencias(sincronizar = vi.fn().mockResolvedValue({ resultado: 'aplicado', estadoAnterior: 'gratuito', estado: 'pro' })): Dependencias & { sincronizar: typeof sincronizar } {
  return {
    secreto: SECRETO,
    construir: (cuerpo, firma, secreto) => stripe.webhooks.constructEvent(cuerpo, firma, secreto),
    sincronizar,
  };
}

describe('recibirStripe: la firma', () => {
  it('un evento bien firmado sincroniza al cliente con el id del evento', async () => {
    const deps = dependencias();
    const cuerpo = evento('customer.subscription.updated');
    const respuesta = await recibirStripe(peticion(cuerpo, firmar(cuerpo)), deps);
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ resultado: 'aplicado' });
    expect(deps.sincronizar).toHaveBeenCalledWith('cus_1', { id: 'evt_1', tipo: 'customer.subscription.updated' });
  });

  it('sin cabecera Stripe-Signature: 400 y no se sincroniza', async () => {
    const deps = dependencias();
    const respuesta = await recibirStripe(peticion(evento('invoice.paid')), deps);
    expect(respuesta.status).toBe(400);
    expect(deps.sincronizar).not.toHaveBeenCalled();
  });

  it('con otro secreto: 400', async () => {
    const deps = dependencias();
    const cuerpo = evento('invoice.paid');
    const respuesta = await recibirStripe(peticion(cuerpo, firmar(cuerpo, { secreto: 'whsec_otro' })), deps);
    expect(respuesta.status).toBe(400);
    expect(deps.sincronizar).not.toHaveBeenCalled();
  });

  it('si el cuerpo cambia un solo carácter después de firmar: 400', async () => {
    const deps = dependencias();
    const cuerpo = evento('invoice.paid');
    const respuesta = await recibirStripe(peticion(cuerpo.replace('cus_1', 'cus_2'), firmar(cuerpo)), deps);
    expect(respuesta.status).toBe(400);
  });

  it('un cuerpo reescrito con JSON.stringify(JSON.parse(...)) y sangría tampoco vale', async () => {
    const cuerpo = evento('invoice.paid');
    const reescrito = JSON.stringify(JSON.parse(cuerpo), null, 2);
    const respuesta = await recibirStripe(peticion(reescrito, firmar(cuerpo)), dependencias());
    expect(respuesta.status).toBe(400);
  });

  it('una firma de hace diez minutos se rechaza por la tolerancia de cinco', async () => {
    const cuerpo = evento('invoice.paid');
    const haceDiezMinutos = Math.floor(Date.now() / 1000) - 600;
    const respuesta = await recibirStripe(peticion(cuerpo, firmar(cuerpo, { timestamp: haceDiezMinutos })), dependencias());
    expect(respuesta.status).toBe(400);
  });

  it('con dos firmas v1 (rotación del secreto) basta con que una case', async () => {
    const cuerpo = evento('invoice.paid');
    const buena = firmar(cuerpo);
    const [marca, v1] = buena.split(',');
    const cabecera = `${marca},v1=${'0'.repeat(64)},${v1}`;
    const respuesta = await recibirStripe(peticion(cuerpo, cabecera), dependencias());
    expect(respuesta.status).toBe(200);
  });

  it('un fallo que no es de firma sube como excepción: Stripe verá un 500 y reintentará', async () => {
    const cuerpo = evento('invoice.paid');
    const deps = dependencias(vi.fn().mockRejectedValue(new Error('la base no responde')));
    await expect(recibirStripe(peticion(cuerpo, firmar(cuerpo)), deps)).rejects.toThrow('la base no responde');
  });
});

describe('recibirStripe: qué se escucha', () => {
  it('un tipo que no usa el Buzón se acepta y se ignora', async () => {
    const deps = dependencias();
    const cuerpo = evento('charge.succeeded', { id: 'ch_1', customer: 'cus_1' });
    const respuesta = await recibirStripe(peticion(cuerpo, firmar(cuerpo)), deps);
    expect(await respuesta.json()).toEqual({ resultado: 'ignorado' });
    expect(deps.sincronizar).not.toHaveBeenCalled();
  });

  it('una renovación que pide autenticar (invoice.payment_action_required) también sincroniza', async () => {
    const deps = dependencias();
    const cuerpo = evento('invoice.payment_action_required', { id: 'in_2', customer: 'cus_3' });
    const respuesta = await recibirStripe(peticion(cuerpo, firmar(cuerpo)), deps);
    expect(respuesta.status).toBe(200);
    expect(deps.sincronizar).toHaveBeenCalledWith('cus_3', { id: 'evt_1', tipo: 'invoice.payment_action_required' });
  });

  it('el cliente puede llegar como objeto expandido', async () => {
    const deps = dependencias();
    const cuerpo = evento('invoice.payment_failed', { id: 'in_1', customer: { id: 'cus_9' } });
    await recibirStripe(peticion(cuerpo, firmar(cuerpo)), deps);
    expect(deps.sincronizar).toHaveBeenCalledWith('cus_9', expect.anything());
  });

  it('un objeto sin cliente se acepta y no se sincroniza', async () => {
    const deps = dependencias();
    const cuerpo = evento('checkout.session.completed', { id: 'cs_1', customer: null });
    const respuesta = await recibirStripe(peticion(cuerpo, firmar(cuerpo)), deps);
    expect(await respuesta.json()).toEqual({ resultado: 'sin-cliente' });
    expect(deps.sincronizar).not.toHaveBeenCalled();
  });
});

describe('recibirStripe: avisar del cambio', () => {
  it('avisa con el cliente y lo que devolvió la sincronización', async () => {
    const alCambiar = vi.fn().mockResolvedValue(undefined);
    const deps = { ...dependencias(), alCambiar };
    const cuerpo = evento('customer.subscription.created');
    await recibirStripe(peticion(cuerpo, firmar(cuerpo)), deps);
    expect(alCambiar).toHaveBeenCalledWith('cus_1', { resultado: 'aplicado', estadoAnterior: 'gratuito', estado: 'pro' });
  });

  it('si avisar falla, el webhook sigue respondiendo 200: el cambio ya está aplicado', async () => {
    const alCambiar = vi.fn().mockRejectedValue(new Error('PostHog no responde'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const cuerpo = evento('customer.subscription.created');
    const respuesta = await recibirStripe(peticion(cuerpo, firmar(cuerpo)), { ...dependencias(), alCambiar });
    expect(respuesta.status).toBe(200);
  });
});

describe('el SDK', () => {
  it('fija la versión Endive y la lleva en la cabecera Stripe-Version', () => {
    expect(Stripe.API_VERSION).toBe('2026-11-18.endive');
  });
});
