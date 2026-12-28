# source infra/simulada.sh: una nube de mentira en tu ordenador, con moto.
# Antes: uvx --from 'moto[server]' moto_server -p 5111
# Y esta línea en /etc/hosts: 127.0.0.1 123456789012.localhost
export AWS_ENDPOINT_URL=http://localhost:5111
export AWS_ACCESS_KEY_ID=x AWS_SECRET_ACCESS_KEY=x AWS_REGION=eu-south-2
export AWS_DEFAULT_REGION=eu-south-2 NO_PROXY=localhost,.localhost
export TF_VAR_simulada=true TF_VAR_sufijo=2026
export TF_VAR_repo='repo:cadena@123456/compas@456789'
