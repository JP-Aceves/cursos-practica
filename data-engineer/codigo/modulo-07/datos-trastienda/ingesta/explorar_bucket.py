"""Un bucket no es un disco: las «carpetas» son prefijos de la clave, y renombrar una es copiar y borrar cada objeto."""
from ingesta.objetos import cliente

BUCKET = "trastienda-lago"
s3 = cliente()


def carpetas(prefijo: str = "") -> list[str]:
    respuesta = s3.list_objects_v2(Bucket=BUCKET, Prefix=prefijo, Delimiter="/")
    return [p["Prefix"] for p in respuesta.get("CommonPrefixes", [])]


def claves(prefijo: str) -> list[str]:
    return [o["Key"] for o in s3.list_objects_v2(Bucket=BUCKET, Prefix=prefijo).get("Contents", [])]


print("Raíz del bucket:", carpetas())
print("Bajo lake/:", carpetas("lake/"))

s3.put_object(Bucket=BUCKET, Key="pruebas/a/b/c.txt", Body=b"hola")
print("Objetos bajo pruebas/:", claves("pruebas/"))

# No existe «renombrar»: se copia a la clave nueva y se borra la vieja, objeto a objeto.
s3.copy_object(Bucket=BUCKET, Key="pruebas/x/b/c.txt", CopySource={"Bucket": BUCKET, "Key": "pruebas/a/b/c.txt"})
s3.delete_object(Bucket=BUCKET, Key="pruebas/a/b/c.txt")
print("Tras el «renombrado»:", claves("pruebas/"))
s3.delete_object(Bucket=BUCKET, Key="pruebas/x/b/c.txt")
