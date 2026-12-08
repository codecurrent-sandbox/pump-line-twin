#!/usr/bin/env bash
# One-time bootstrap for GitHub Actions -> Azure, without any secrets.
#
# Creates the resource group and two user-assigned managed identities:
#   - id-plt-github-oidc: used by GitHub Actions through OIDC federation.
#     Contributor on the resource group only.
#   - id-plt-acr-pull:    attached to the container apps to pull images.
#     AcrPull on the resource group only.
# Everything else (registry, logs, Container Apps) is deployed by the pipeline
# from infra/main.bicep. Re-running the script is safe.
#
# Usage: infra/bootstrap.sh -s <subscription-id> [-g rg-pump-line-twin] [-l norwayeast] [-r owner/repo]

set -euo pipefail

SUBSCRIPTION_ID=""
RESOURCE_GROUP="rg-pump-line-twin"
LOCATION="norwayeast"
REPO="codecurrent-sandbox/pump-line-twin"
OIDC_IDENTITY="id-plt-github-oidc"
PULL_IDENTITY="id-plt-acr-pull"

while getopts "s:g:l:r:h" opt; do
  case "$opt" in
    s) SUBSCRIPTION_ID="$OPTARG" ;;
    g) RESOURCE_GROUP="$OPTARG" ;;
    l) LOCATION="$OPTARG" ;;
    r) REPO="$OPTARG" ;;
    h) sed -n '2,12p' "$0"; exit 0 ;;
    *) exit 1 ;;
  esac
done

[[ -n "$SUBSCRIPTION_ID" ]] || { echo "Missing -s <subscription-id>" >&2; exit 1; }
command -v az >/dev/null || { echo "az CLI not found" >&2; exit 1; }
command -v gh >/dev/null || { echo "gh CLI not found" >&2; exit 1; }

TENANT_ID=$(az account show --subscription "$SUBSCRIPTION_ID" --query tenantId -o tsv)
SCOPE="/subscriptions/$SUBSCRIPTION_ID/resourceGroups/$RESOURCE_GROUP"
AZ=(--subscription "$SUBSCRIPTION_ID")

echo "Repo:           $REPO"
echo "Subscription:   $SUBSCRIPTION_ID (tenant $TENANT_ID)"
echo "Resource group: $RESOURCE_GROUP ($LOCATION)"

az group create "${AZ[@]}" --name "$RESOURCE_GROUP" --location "$LOCATION" \
  --tags app=pump-line-twin purpose=demo -o none
echo "✓ resource group"

ensure_identity() {
  local name="$1"
  if ! az identity show "${AZ[@]}" -n "$name" -g "$RESOURCE_GROUP" >/dev/null 2>&1; then
    az identity create "${AZ[@]}" -n "$name" -g "$RESOURCE_GROUP" -l "$LOCATION" -o none
  fi
  az identity show "${AZ[@]}" -n "$name" -g "$RESOURCE_GROUP" --query "[clientId, principalId, id]" -o tsv | paste -s -
}

read -r OIDC_CLIENT_ID OIDC_PRINCIPAL_ID _ <<<"$(ensure_identity "$OIDC_IDENTITY")"
read -r _ PULL_PRINCIPAL_ID PULL_IDENTITY_ID <<<"$(ensure_identity "$PULL_IDENTITY")"
echo "✓ managed identities"

assign_role() {
  local principal="$1" role="$2"
  local existing
  existing=$(az role assignment list "${AZ[@]}" --assignee "$principal" --role "$role" --scope "$SCOPE" --query "length(@)" -o tsv)
  if [[ "$existing" == "0" ]]; then
    # A fresh identity can take a moment to replicate.
    for attempt in 1 2 3 4 5 6; do
      if az role assignment create "${AZ[@]}" --assignee-object-id "$principal" \
          --assignee-principal-type ServicePrincipal --role "$role" --scope "$SCOPE" -o none; then
        break
      fi
      [[ "$attempt" == "6" ]] && { echo "Role assignment $role failed" >&2; exit 1; }
      echo "  · waiting for identity replication ($attempt)"; sleep 10
    done
  fi
}

assign_role "$OIDC_PRINCIPAL_ID" "Contributor"
assign_role "$PULL_PRINCIPAL_ID" "AcrPull"
echo "✓ role assignments (scoped to $RESOURCE_GROUP)"

# Newer repositories sign their OIDC tokens with an immutable subject that includes the
# owner and repository IDs, so ask GitHub for the prefix instead of assuming repo:<owner>/<name>.
SUBJECT_PREFIX=$(gh api "repos/$REPO/actions/oidc/customization/sub" --jq '.sub_claim_prefix // empty' 2>/dev/null || true)
[[ -n "$SUBJECT_PREFIX" ]] || SUBJECT_PREFIX="repo:$REPO"

set_federated_credential() {
  local name="$1" subject="$2"
  if az identity federated-credential show "${AZ[@]}" --name "$name" --identity-name "$OIDC_IDENTITY" -g "$RESOURCE_GROUP" >/dev/null 2>&1; then
    az identity federated-credential update "${AZ[@]}" --name "$name" --identity-name "$OIDC_IDENTITY" \
      -g "$RESOURCE_GROUP" --issuer "https://token.actions.githubusercontent.com" \
      --subject "$subject" --audiences "api://AzureADTokenExchange" -o none
  else
    az identity federated-credential create "${AZ[@]}" --name "$name" --identity-name "$OIDC_IDENTITY" \
      -g "$RESOURCE_GROUP" --issuer "https://token.actions.githubusercontent.com" \
      --subject "$subject" --audiences "api://AzureADTokenExchange" -o none
  fi
  echo "  · $subject"
}

set_federated_credential "gh-main" "$SUBJECT_PREFIX:ref:refs/heads/main"
set_federated_credential "gh-env-dev" "$SUBJECT_PREFIX:environment:dev"
set_federated_credential "gh-env-prod" "$SUBJECT_PREFIX:environment:prod"
echo "✓ federated credentials"

# IDs only, no secrets: the repository holds no Azure credentials at all.
gh variable set AZURE_CLIENT_ID --repo "$REPO" --body "$OIDC_CLIENT_ID"
gh variable set AZURE_TENANT_ID --repo "$REPO" --body "$TENANT_ID"
gh variable set AZURE_SUBSCRIPTION_ID --repo "$REPO" --body "$SUBSCRIPTION_ID"
gh variable set AZURE_RESOURCE_GROUP --repo "$REPO" --body "$RESOURCE_GROUP"
gh variable set AZURE_LOCATION --repo "$REPO" --body "$LOCATION"
gh variable set AZURE_PULL_IDENTITY_ID --repo "$REPO" --body "$PULL_IDENTITY_ID"
echo "✓ GitHub variables set on $REPO"
