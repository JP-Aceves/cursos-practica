"""De PyTorch a ONNX: que dé lo mismo, que pese menos y cuánto tarda."""
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
import timm
import torch
from onnxruntime.quantization import CalibrationDataReader, QuantType, quantize_static
from onnxruntime.quantization.shape_inference import quant_pre_process
from torch.utils.data import DataLoader

from fotos import CLASES, Fotos

RUTA = Path("modelos/cajas.onnx")


def exportar(modelo, ejemplo):
    lote = torch.export.Dim("lote", min=1, max=64)
    programa = torch.onnx.export(modelo, (ejemplo,), dynamo=True, input_names=["foto"], output_names=["puntos"],
                                 dynamic_shapes=({0: lote},), verbose=False)
    programa.save(RUTA, external_data=False)


class Muestra(CalibrationDataReader):
    """Fotos de entreno para que la herramienta sepa entre qué valores se mueve cada capa."""
    def __init__(self, n=100):
        datos = Fotos("entreno", limite=n // 4)
        self.fotos = iter([{"foto": datos[i][0][None].numpy()} for i in range(len(datos))])

    def get_next(self):
        return next(self.fotos, None)


def sesion(ruta, hilos=1):
    o = ort.SessionOptions()
    o.intra_op_num_threads = hilos
    return ort.InferenceSession(str(ruta), o, providers=["CPUExecutionProvider"])


def tiempos(f, x, veces=150):
    """Calienta, mide y devuelve la mediana y el percentil 95 en milisegundos."""
    for _ in range(15):
        f(x)
    t = []
    for _ in range(veces):
        a = time.perf_counter()
        f(x)
        t.append((time.perf_counter() - a) * 1000)
    return np.percentile(t, [50, 95])


def main():
    torch.set_num_threads(1)
    modelo = timm.create_model("resnet18.a1_in1k", num_classes=len(CLASES))
    modelo.load_state_dict(torch.load("modelos/cajas.pt", weights_only=True))
    modelo.eval()
    x, y = next(iter(DataLoader(Fotos("prueba"), 240)))
    exportar(modelo, x[:2])
    quant_pre_process(str(RUTA), "modelos/previo.onnx")
    chico = Path("modelos/cajas.int8.onnx")
    quantize_static("modelos/previo.onnx", str(chico), Muestra(), per_channel=True,
                    activation_type=QuantType.QUInt8, weight_type=QuantType.QInt8)
    with torch.inference_mode():
        ref = modelo(x).numpy()
        print(f"{'PyTorch':12} acierto {(ref.argmax(1) == y.numpy()).mean():.1%} · {'%.1f / %.1f ms' % tuple(tiempos(modelo, x[:1]))}")
    for nombre, ruta in (("ONNX", RUTA), ("ONNX int8", chico)):
        s = sesion(ruta)
        sale = np.concatenate([s.run(None, {"foto": t.numpy()})[0] for t in x.split(60)])
        t = tiempos(lambda f, s=s: s.run(None, {"foto": f}), x[:1].numpy())
        print(f"{nombre:12} acierto {(sale.argmax(1) == y.numpy()).mean():.1%} · {t[0]:.1f} / {t[1]:.1f} ms · "
              f"{ruta.stat().st_size / 1e6:.1f} MB · diferencia máxima {np.abs(sale - ref).max():.5f}")


if __name__ == "__main__":
    main()
