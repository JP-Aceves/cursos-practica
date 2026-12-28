"""subprocess.run con una lista de argumentos: sin shell, sin troceo y con el código a la vista."""

import subprocess

r = subprocess.run(["ls", "/no/existe"], capture_output=True, text=True)
print("returncode:", r.returncode, "| stderr:", r.stderr.strip())

try:
    subprocess.run(["ls", "/no/existe"], check=True, capture_output=True)
except subprocess.CalledProcessError as error:
    print("check=True lanza CalledProcessError con returncode", error.returncode)

try:
    subprocess.run(["programa-que-no-existe"])
except FileNotFoundError as error:
    print("sin el programa:", error)

try:
    subprocess.run(["sleep", "5"], timeout=1)
except subprocess.TimeoutExpired as error:
    print("timeout tras", error.timeout, "s")

print("muerto por SIGTERM:", subprocess.run(["sh", "-c", "kill -TERM $$"]).returncode)

nombre = "x; echo INYECTADO"
print("--- con shell=True y un f-string")
subprocess.run(f"echo {nombre}", shell=True)
print("--- con lista de argumentos")
subprocess.run(["echo", nombre])
