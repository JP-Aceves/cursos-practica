"""¿Se llega de aquí a allí? Lee la red de verdad y lo contesta con su porqué."""
import sys

import boto3


def leer(entorno):
    """Subredes con su tabla de rutas, y grupos con sus reglas de entrada."""
    ec2 = boto3.client("ec2")
    vpc = ec2.describe_vpcs(Filters=[{"Name": "tag:Name", "Values": [f"muelle-{entorno}"]}])["Vpcs"][0]["VpcId"]
    aqui = [{"Name": "vpc-id", "Values": [vpc]}]
    rutas = {a["SubnetId"]: t["Routes"] for t in ec2.describe_route_tables(Filters=aqui)["RouteTables"]
             for a in t["Associations"] if "SubnetId" in a}
    redes = {s["SubnetId"]: next(t["Value"] for t in s["Tags"] if t["Key"] == "Name") for s in ec2.describe_subnets(Filters=aqui)["Subnets"]}
    grupos = {next(t["Value"] for t in g["Tags"] if t["Key"] == "capa"): g
              for g in ec2.describe_security_groups(Filters=aqui)["SecurityGroups"] if g.get("Tags")}
    return {nombre: rutas.get(i, []) for i, nombre in redes.items()}, grupos

def salida(rutas):
    """Por dónde sale a internet una subred."""
    for r in rutas:
        if r.get("DestinationCidrBlock") == "0.0.0.0/0":
            return "internet, en los dos sentidos" if r.get("GatewayId", "").startswith("igw-") else "solo hacia fuera, por el NAT"
    return "sin salida"

def entra(grupos, desde, hasta, puerto):
    """¿Deja el grupo de `hasta` que le hable `desde` en ese puerto?"""
    for regla in grupos[hasta]["IpPermissions"]:
        if regla["IpProtocol"] != "-1" and not regla["FromPort"] <= puerto <= regla["ToPort"]:
            continue
        if desde == "internet" and any(r["CidrIp"] == "0.0.0.0/0" for r in regla["IpRanges"]):
            return True
        if desde in grupos and any(p["GroupId"] == grupos[desde]["GroupId"] for p in regla["UserIdGroupPairs"]):
            return True
    return False

def main():
    redes, grupos = leer(sys.argv[1] if len(sys.argv) > 1 else "prod")
    for nombre, rutas in sorted(redes.items()):
        print(f"{nombre:<22}{salida(rutas)}")
    print()
    for desde, hasta, puerto in (("internet", "balanceador", 443), ("internet", "app", 8080), ("internet", "datos", 5432),
                                 ("balanceador", "app", 8080), ("balanceador", "datos", 5432), ("app", "datos", 5432)):
        print(f"{desde:>12} → {hasta:<12}{puerto:<6}{'sí' if entra(grupos, desde, hasta, puerto) else 'no'}")

if __name__ == "__main__":
    main()
