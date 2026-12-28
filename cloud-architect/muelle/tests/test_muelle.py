"""Lo que no puede dejar de ser verdad. No necesita ni nube ni Terraform."""
import pytest

import azure_rbac
import compromisos
import computo
import conectar
import cuentas
import oidc
import plan_ip
import politicas as p
import revisar
from caida import por_zona


def test_en_serie_resta_y_en_paralelo_suma():
    assert cuentas.serie(0.999, 0.999) < 0.999 < cuentas.paralelo(0.999, 2)

def test_dos_en_la_misma_zona_no_son_independientes():
    juntas, separadas = (cuentas.simular(0.002, 0.003, z, m, horas=200_000) for z, m in ((1, 2), (2, 1)))
    assert juntas < separadas

def test_el_plan_no_choca():
    assert not plan_ip.choques(plan_ip.PLAN)
    assert plan_ip.choques(plan_ip.PLAN | {"naviera": "10.0.0.0/20"})

def test_nadie_hace_de_puente():
    assert not conectar.se_llegan("a", "c", {("a", "b"), ("b", "c")})

@pytest.mark.parametrize("accion,contexto,limite,sale", [
    ("s3:PutObject", {"aws:RequestedRegion": "eu-south-2"}, None, True),
    ("s3:PutObject", {"aws:RequestedRegion": "us-east-1"}, None, False),
    ("s3:PutObject", {}, None, False),
    ("cloudtrail:StopLogging", {"aws:RequestedRegion": "eu-south-2"}, None, False),
    ("iam:CreateRole", {}, None, True),
    ("iam:CreateRole", {}, p.LIMITE, False)])
def test_las_barreras_ganan(accion, contexto, limite, sale):
    assert p.decidir(accion, "*", p.AMPLIA, p.BARRERAS, limite, contexto)[0] is sale

def test_lo_que_no_se_dice_es_que_no():
    assert not p.decidir("dynamodb:DeleteTable", p.TABLA, p.TRABAJADOR)[0]

def test_el_asterisco_deja_entrar_a_un_extrano():
    extrano = oidc.firmar("repo:muelle-gratis@999/x@1:pull_request")
    assert oidc.entra(extrano, "repo:muelle*") == "sí"
    assert oidc.entra(extrano, oidc.BUENA) != "sí"

def test_otra_firma_no_entra():
    assert oidc.entra(oidc.firmar(oidc.BUENA, clave=oidc.OTRA), oidc.BUENA) != "sí"

def test_la_funcion_gana_con_poco_y_pierde_con_mucho():
    assert computo.funcion(30_000, 0.2) < computo.contenedor(2) < computo.funcion(30_000_000, 0.2)

def test_tres_zonas_piden_menos_de_mas():
    assert por_zona(8, 3) * 3 < por_zona(8, 2) * 2

def test_en_azure_un_rol_pequeno_no_quita():
    assert azure_rbac.permiso("equipo", "Microsoft.Storage/storageAccounts/write", f"{azure_rbac.PROD}/resourceGroups/tienda")
    assert not azure_rbac.permiso("equipo", "Microsoft.Storage/storageAccounts/write", f"{azure_rbac.PROD}/resourceGroups/pagos")

def test_prometer_el_pico_sale_caro():
    assert compromisos.coste(compromisos.mejor()) < compromisos.coste(0) < compromisos.coste(max(compromisos.HORAS))

def test_revisar_ve_una_puerta_abierta():
    r = {"address": "x", "type": "aws_vpc_security_group_ingress_rule", "values": {"cidr_ipv4": "0.0.0.0/0", "from_port": 22}}
    assert revisar.revisar({"values": {"root_module": {"resources": [r]}}})[1]


def test_paridad_dice_lo_que_falta_en_azure():
    from paridad import comparar
    r = comparar()
    assert all(aws for aws, _ in r.values())
    assert [d for d, (_, azure) in r.items() if not azure] == [
        "la tabla no se borra sola", "lo que falla se aparta", "se despliega sin claves"]
