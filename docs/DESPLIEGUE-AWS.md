# Desplegar MyWallets en AWS

```
Internet ──HTTPS──> balanceador (ALB) ──> front (Fargate) ──> API privada (Fargate) ──> PostgreSQL (RDS)
```

`infra/aws.yaml` crea todo lo anterior. Los comandos son para **PowerShell**, en una sola ventana: varios pasos reutilizan variables de los anteriores. Si la cierras, repite el paso 3.

**Costo aproximado en Oregón: 65 USD al mes**, uses o no la aplicación: contenedores 20, balanceador 17, base de datos 14, direcciones IP públicas 15. Compruébalo en <https://calculator.aws>.

**Con el plan gratuito:** no te cobra, pero termina a los 6 meses o al agotar los créditos, lo que ocurra antes. A 65 USD al mes, 100 USD duran alrededor de mes y medio y 200 USD, unos tres meses. Al terminar, AWS cierra la cuenta y pierdes el acceso a la aplicación y a los datos; los borra a los 90 días si no pasas al plan de pago. Con el plan de pago conservas los créditos que queden, pero lo que los supere se cobra a tu tarjeta. Detalles en <https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html>.

**Qué se probó:** las dos imágenes juntas en local, con una base vacía y las cabeceras que envía el ALB, y la plantilla con `cfn-lint`. La plantilla todavía no se ha ejecutado en una cuenta de AWS.

## 1. Preparar la cuenta

1. Crea la cuenta en <https://aws.amazon.com> y activa MFA en el usuario raíz (*IAM → Security credentials*).
2. En *Billing → Budgets*, crea un presupuesto mensual con aviso por correo, por ejemplo de 70 USD. En las opciones avanzadas excluye los créditos; si no, el gasto puede aparecer como 0 mientras se consumen. El saldo y su vencimiento están en *Billing → Credits*.
3. En *IAM → Users*, crea un usuario con acceso a la consola, el permiso `AdministratorAccess` y MFA. Usa ese usuario a partir de aquí, no el raíz.
4. Ten un dominio. HTTPS lo necesita y la sesión no funciona sin HTTPS. Sirve cualquier proveedor.

## 2. Instalar las herramientas

Necesitas Docker Desktop abierto y AWS CLI 2.32 o posterior:

```powershell
winget install Amazon.AWSCLI
```

Abre una ventana nueva e inicia sesión con el usuario del paso 1. Se abre el navegador y no hace falta crear claves de acceso:

```powershell
aws --version
aws configure set region us-west-2
aws login
aws sts get-caller-identity
```

## 3. Definir las variables

Cambia el dominio por el tuyo:

```powershell
$dominio = "app.tudominio.com"
$region  = "us-west-2"
$front   = "C:\Users\mikeydrako123\Desktop\Projects\MyWallets\MyWalletsFE"
$back    = "C:\Users\mikeydrako123\Desktop\Projects\MyWallets\MyWalletsBE"

$cuenta   = aws sts get-caller-identity --query Account --output text
$registro = "$cuenta.dkr.ecr.$region.amazonaws.com"
$vpc      = aws ec2 describe-vpcs --filters Name=is-default,Values=true --query "Vpcs[0].VpcId" --output text
$rango    = aws ec2 describe-vpcs --vpc-ids $vpc --query "Vpcs[0].CidrBlock" --output text
$subredes = (aws ec2 describe-subnets --filters Name=vpc-id,Values=$vpc Name=default-for-az,Values=true --query "Subnets[0:2].SubnetId" --output text) -replace "\s+", ","
Set-Location $front
"$cuenta | $vpc | $rango | $subredes"
```

Deben salir los cuatro valores, con dos subredes separadas por una coma. Si la VPC sale como `None`, créala con `aws ec2 create-default-vpc` y repite.

## 4. Pedir el certificado HTTPS

```powershell
$cert = aws acm request-certificate --domain-name $dominio --validation-method DNS --query CertificateArn --output text
Start-Sleep 10
aws acm describe-certificate --certificate-arn $cert --query "Certificate.DomainValidationOptions[0].ResourceRecord"
```

En tu proveedor de dominio, crea un registro **CNAME** con el `Name` y el `Value` que aparecen. Si usas Cloudflare, en modo "solo DNS". Luego espera la validación, que suele tardar unos minutos:

```powershell
aws acm wait certificate-validated --certificate-arn $cert
```

Si cerraste la ventana, recupera `$cert` así:

```powershell
$cert = aws acm list-certificates --query "CertificateSummaryList[?DomainName=='$dominio'].CertificateArn | [0]" --output text
```

## 5. Crear los secretos

Se generan al azar y quedan cifrados en AWS. **Hazlo una sola vez.**

```powershell
$claveBase = python -c "import secrets; print(secrets.token_hex(24))"
$jwt       = python -c "import secrets; print(secrets.token_hex(32))"
$servicio  = python -c "import secrets; print(secrets.token_hex(32))"
aws ssm put-parameter --type SecureString --name /mywallets/db-password --value $claveBase
aws ssm put-parameter --type SecureString --name /mywallets/jwt-secret --value $jwt
aws ssm put-parameter --type SecureString --name /mywallets/service-token --value $servicio
```

## 6. Crear la infraestructura, apagada

El primer comando solo hace falta en cuentas nuevas; si responde que el rol ya existe, continúa.

```powershell
aws iam create-service-linked-role --aws-service-name ecs.amazonaws.com
aws cloudformation deploy --stack-name mywallets --template-file infra/aws.yaml --capabilities CAPABILITY_IAM --parameter-overrides "VpcId=$vpc" "VpcCidr=$rango" "SubnetIds=$subredes" "CertificateArn=$cert" "Copies=0" "BackupDays=1"
```

La base de datos es lo que más tarda. `BackupDays=1` es el máximo de días de respaldo que suele admitir el plan gratuito; con el plan de pago, usa `"BackupDays=7"`. Si la creación falla, mira la causa en *Events*, borra la pila (`aws cloudformation delete-stack --stack-name mywallets`) y repite.

Después, guarda la dirección de la base:

```powershell
$servidor = aws cloudformation describe-stacks --stack-name mywallets --query "Stacks[0].Outputs[?OutputKey=='DbHost'].OutputValue" --output text
$claveBase = aws ssm get-parameter --with-decryption --name /mywallets/db-password --query Parameter.Value --output text
aws ssm put-parameter --type SecureString --name /mywallets/database-url --value "postgresql+psycopg://mywallets:$claveBase@${servidor}:5432/mywallets?sslmode=require"
```

## 7. Construir y subir las imágenes

Cada imagen lleva el identificador de su commit. **Haz commit antes en los dos repositorios**; los dos `git status` deben salir vacíos:

```powershell
git -C $front status --short
git -C $back status --short
```

```powershell
$webTag = git -C $front rev-parse --short HEAD
$apiTag = git -C $back rev-parse --short HEAD
cmd /c "aws ecr get-login-password --region $region | docker login --username AWS --password-stdin $registro"
docker build --platform linux/amd64 -t "$registro/mywallets-web:$webTag" $front
docker build --platform linux/amd64 -t "$registro/mywallets-api:$apiTag" $back
docker push "$registro/mywallets-web:$webTag"
docker push "$registro/mywallets-api:$apiTag"
```

El inicio de sesión va dentro de `cmd /c` porque PowerShell 5.1 altera la contraseña al pasarla de un programa a otro.

## 8. Preparar la base de datos

Indica las imágenes, todavía apagadas, y aplica las migraciones:

```powershell
aws cloudformation deploy --stack-name mywallets --template-file infra/aws.yaml --capabilities CAPABILITY_IAM --parameter-overrides "WebTag=$webTag" "ApiTag=$apiTag" "Copies=0"
$sg = aws cloudformation describe-stacks --stack-name mywallets --query "Stacks[0].Outputs[?OutputKey=='ApiSecurityGroup'].OutputValue" --output text
$tarea = aws ecs run-task --cluster mywallets --task-definition mywallets-migrate --launch-type FARGATE --network-configuration "awsvpcConfiguration={subnets=[$subredes],securityGroups=[$sg],assignPublicIp=ENABLED}" --query "tasks[0].taskArn" --output text
aws ecs wait tasks-stopped --cluster mywallets --tasks $tarea
aws ecs describe-tasks --cluster mywallets --tasks $tarea --query "tasks[0].[containers[0].exitCode, stoppedReason]"
```

El primer valor debe ser `0`. **Si no lo es, no sigas**; mira la causa con `aws logs tail /mywallets --since 15m`.

## 9. Encender

```powershell
aws cloudformation deploy --stack-name mywallets --template-file infra/aws.yaml --capabilities CAPABILITY_IAM --parameter-overrides "Copies=1"
aws cloudformation describe-stacks --stack-name mywallets --query "Stacks[0].Outputs[?OutputKey=='AlbDns'].OutputValue" --output text
```

En tu proveedor de dominio, crea un **CNAME** de `app` (tu subdominio) a la dirección que muestra el segundo comando.

## 10. Comprobar

- [ ] `https://app.tudominio.com` abre el login, y `http://` redirige a `https://`.
- [ ] Puedes registrarte, entrar, crear una cuenta y añadir un movimiento.
- [ ] En el registro, tu IP aparece en las solicitudes de la API. Compárala con la de <https://checkip.amazonaws.com>:

```powershell
aws logs tail /mywallets --since 10m --log-stream-name-prefix api
```

Si en su lugar sale una IP `172.31.x.x`, todos los usuarios comparten el límite de intentos: revisa que `VpcCidr` coincida con el rango del paso 3.

## Publicar una versión nueva

1. Haz commit en los repositorios que cambiaron y repite los pasos 3 y 7. Si solo cambió uno, omite el `build` y el `push` del otro: esa etiqueta ya existe y no se puede sobrescribir.
2. **Sin migraciones nuevas:**

```powershell
aws cloudformation deploy --stack-name mywallets --template-file infra/aws.yaml --capabilities CAPABILITY_IAM --parameter-overrides "WebTag=$webTag" "ApiTag=$apiTag" "Copies=1"
```

3. **Con migraciones nuevas:** respalda la base y repite los pasos 8 y 9. La aplicación queda fuera de servicio unos minutos, porque el paso 8 la apaga para que la API nueva no arranque antes de migrar.

```powershell
$base  = aws cloudformation describe-stacks --stack-name mywallets --query "Stacks[0].Outputs[?OutputKey=='DbId'].OutputValue" --output text
$copia = "mywallets-" + (Get-Date -Format "yyyyMMdd-HHmm")
aws rds create-db-snapshot --db-instance-identifier $base --db-snapshot-identifier $copia
aws rds wait db-snapshot-available --db-snapshot-identifier $copia
```

La API se detiene alrededor de un minuto en cada publicación: nunca hay dos copias a la vez, porque los límites de intentos se guardan en su memoria.

## Si algo falla

| Síntoma | Qué revisar |
|---|---|
| La pila termina en `ROLLBACK` | *CloudFormation → mywallets → Events*: el primer error en rojo es la causa |
| `503` | El front no ha arrancado: `aws logs tail /mywallets --since 15m --log-stream-name-prefix web` |
| "No se pudo conectar con el servicio financiero" | La API no ha arrancado: el mismo comando con el prefijo `api` |
| Error `500` al guardar | Faltan migraciones: repite el paso 8 |
| `403` al entrar o guardar | Se está entrando sin HTTPS, o hay un proxy delante del ALB que cambia el dominio |

**Volver a la versión anterior:** publica con las etiquetas anteriores. Eso no deshace las migraciones: si el problema está en los datos, restaura el respaldo desde *RDS → Snapshots*. Se crea una base nueva; actualiza su dirección en `/mywallets/database-url` y reinicia la API.

## Apagar o borrar

`"Copies=0"` apaga los contenedores, pero el balanceador y la base siguen cobrando. Para borrarlo todo:

```powershell
$base = aws cloudformation describe-stacks --stack-name mywallets --query "Stacks[0].Outputs[?OutputKey=='DbId'].OutputValue" --output text
aws rds modify-db-instance --db-instance-identifier $base --no-deletion-protection --apply-immediately
aws cloudformation delete-stack --stack-name mywallets
```

Queda un respaldo final de la base, que cobra un poco por almacenamiento hasta que lo borres.

## Límites conocidos

- Cualquiera que conozca la dirección puede registrarse, y no hay recuperación de contraseña ni verificación de correo.
- La base empieza vacía: los datos locales no se copian.
- Hay una sola copia de cada parte. Si falla, AWS la reinicia, con una interrupción breve.
- Con CloudFront delante cambian `TRUSTED_PROXY_COUNT` (a `2`) y la política de cabeceras; ver `ESTADO-AUDITORIA.md`.
