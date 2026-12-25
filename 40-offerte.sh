#!/bin/sh
set -eu
umask 077
file=/etc/nginx/offerte.inc
case "${CRM_ENVIRONMENT:-}" in
    production)
        domain=crm.energx.nl
        hosts='^(www\.)?energx\.nl$'
        ;;
    development)
        domain=dev-crm.energx.nl
        hosts='^dev\.energx\.nl$'
        ;;
    *)
        echo 'Configure CRM_ENVIRONMENT before accepting quotes.' >&2
        exit 1
        ;;
esac
case "${CRM_API_KEY:-}" in
    ''|*[!A-Za-z0-9_-]*) echo 'Set a valid runtime CRM_API_KEY.' >&2; exit 1 ;;
esac
{
    printf 'if ($host !~* "%s") { return 403; }\n' "$hosts"
    printf 'proxy_set_header Host %s;\n' "$domain"
    printf 'proxy_set_header X-Api-Key "%s";\n' "$CRM_API_KEY"
    printf 'proxy_pass https://%s/api/v1/offer;\n' "$domain"
} > "$file"
