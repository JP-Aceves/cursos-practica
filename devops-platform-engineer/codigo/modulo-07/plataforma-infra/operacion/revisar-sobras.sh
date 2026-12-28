#!/usr/bin/env bash
# revisar-sobras: lista lo que sigue cobrando en una región después de terraform destroy.
# Solo lee: no borra nada. Necesita la AWS CLI con sesión iniciada (aws sso login).
# Uso: revisar-sobras.sh [-r región] [-p perfil]
set -euo pipefail

uso() {
  echo "uso: ${0##*/} [-r región] [-p perfil]" >&2
  echo "  -r región  región a revisar (por defecto eu-west-1)" >&2
  echo "  -p perfil  perfil de la AWS CLI (por defecto el de AWS_PROFILE)" >&2
}

main() {
  local region=eu-west-1 opcion
  local -a perfil=()
  while getopts ':r:p:h' opcion; do
    case "$opcion" in
      r) region=$OPTARG ;;
      p) perfil=(--profile "$OPTARG") ;;
      h) uso; return 0 ;;
      *) uso; return 2 ;;
    esac
  done
  local -a aws=(aws "${perfil[@]}" --region "$region" --output text)

  echo "== Puertas NAT que no están borradas"
  "${aws[@]}" ec2 describe-nat-gateways --filter Name=state,Values=pending,available \
    --query 'NatGateways[].[NatGatewayId,SubnetId,State]'
  echo "== IP elásticas (cada IPv4 pública se cobra por hora, también ociosa)"
  "${aws[@]}" ec2 describe-addresses --query 'Addresses[].[PublicIp,AllocationId,AssociationId]'
  echo "== Balanceadores"
  "${aws[@]}" elbv2 describe-load-balancers --query 'LoadBalancers[].[LoadBalancerName,Type,State.Code]'
  echo "== Clústeres de EKS"
  "${aws[@]}" eks list-clusters --query 'clusters[]'
  echo "== Bases de datos y copias manuales de RDS (las copias no se borran con la base)"
  "${aws[@]}" rds describe-db-instances --query 'DBInstances[].[DBInstanceIdentifier,DBInstanceStatus]'
  "${aws[@]}" rds describe-db-snapshots --snapshot-type manual --query 'DBSnapshots[].[DBSnapshotIdentifier,Status]'
  echo "== Grupos de logs (conservan el texto hasta que caduque su retención)"
  "${aws[@]}" logs describe-log-groups --query 'logGroups[].[logGroupName,retentionInDays]'
  echo "== Secretos (uno borrado sigue unos días en recuperación)"
  "${aws[@]}" secretsmanager list-secrets --include-planned-deletion --query 'SecretList[].[Name,DeletedDate]'
  echo "== Buckets (uno con objetos no se destruye solo)"
  "${aws[@]}" s3api list-buckets --query 'Buckets[].Name'
  echo "== Repositorios de imágenes de ECR"
  "${aws[@]}" ecr describe-repositories --query 'repositories[].repositoryName'
  echo "revisar-sobras: lo que haya arriba sigue en tu cuenta. Una lista vacía es lo que buscas."
}

main "$@"
