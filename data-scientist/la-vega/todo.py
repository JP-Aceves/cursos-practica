"""De los datos crudos a la lista de llamadas, en orden y de una vez."""
import subprocess
import sys
import time

PASOS = ["generar_clientes.py", "limpiar.py", "tabla.py", "entrenar.py", "puntuar.py"]


def ejecutar(pasos=PASOS):
    for paso in pasos:
        inicio = time.perf_counter()
        r = subprocess.run([sys.executable, paso], capture_output=True, text=True)
        print(f"{'bien' if r.returncode == 0 else 'MAL '} {paso:<22} {time.perf_counter() - inicio:.1f} s")
        if r.returncode:
            sys.exit(r.stderr[-800:])   # se para en el primero que falla


if __name__ == "__main__":
    ejecutar()
