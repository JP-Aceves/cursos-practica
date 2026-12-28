import ipaddress

vpc = ipaddress.ip_network("10.30.0.0/16")
subredes = list(vpc.subnets(new_prefix=24))
for i, zona in enumerate("abc"):
    print(f"publica-{zona}  {subredes[i]}   {subredes[i].num_addresses - 2} hosts")
for i, zona in enumerate("abc"):
    print(f"privada-{zona}  {subredes[10 + i]}  {subredes[10 + i].num_addresses - 2} hosts")

print(ipaddress.ip_interface("192.168.1.100/26").network)
print(ipaddress.ip_interface("10.0.0.77/26").network)
print(ipaddress.ip_network("172.16.0.0/12")[-1])
print(ipaddress.ip_network("10.0.0.0/26").num_addresses - 2)
print(ipaddress.ip_network("10.30.0.0/16").num_addresses)
print(ipaddress.ip_network("10.30.0.0/24").overlaps(ipaddress.ip_network("10.30.0.128/25")))
