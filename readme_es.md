# API de Gestión de Autoridad Certificadora (CA) y Certificados Digitales

Esta API RESTful, desarrollada con **NestJS**, permite la creación y administración completa de una Autoridad Certificadora (CA) raíz y la emisión de certificados para entidades finales (End Entity), incluyendo funcionalidades avanzadas de firma digital y revocación.

## Características Principales

### 1. Gestión de Autoridad Certificadora (CA)
- **Certificado Raíz:** Generación de certificados raíz auto-firmados.
- **Seguridad Criptográfica:** Generación de pares de llaves (RSA 4096 bits para CA).
- **Almacenamiento Seguro:** Las llaves privadas se almacenan en la base de datos **encriptadas mediante AES-256-CBC** utilizando un secreto de entorno.
- **Configuración:** Parámetros personalizables de validez, algoritmos y nombres distintivos (DN).

### 2. Gestión de Certificados de Entidad Final
- **Generación de CSR:** Creación de Solicitudes de Firma de Certificado y llaves privadas para clientes.
- **Proceso de Firma:** Firma de certificados (X.509) por parte de la CA.
- **Propósitos:** Soporte para diferentes extensiones (Autenticación de servidor, cliente, etc.).
- **Formatos:** Exportación y descarga de certificados en formato PEM.

### 3. Revocación y Validación
- **Revocación:** Capacidad de revocar certificados emitidos con motivo de revocación.
- **Generación de CRL:** Creación dinámica de Listas de Revocación de Certificados firmadas por la CA.
- **Verificación de Estado:** Endpoint para consultar si un certificado sigue siendo válido o ha sido revocado.

## Stack Tecnológico

- **Framework**: NestJS (TypeScript)
- **Base de Datos**: PostgreSQL con TypeORM
- **Criptografía**: node-forge, crypto (nativo de Node.js)
- **Documentación**: Swagger / OpenAPI 3.0
- **Contenedores**: Docker & Docker Compose

## Requisitos Previos

- **Node.js**: v24 o superior.
- **PostgreSQL**: Instancia activa (configurada por defecto en puerto 5435).
- **npm**: Gestor de paquetes.

## Instalación y Configuración

1. **Instalar dependencias**:
   ```bash
   npm install
   ```

2. **Configurar variables de entorno**:
   Revisar el archivo `.env` en la raíz. Asegúrese de definir un secreto robusto para `PRIVATE_KEY_ENCRYPTION_SECRET`.

3. **Inicializar Base de Datos**:
   Ejecute el script adjunto para crear la base de datos dedicada:
   ```bash
   node create-db.js
   ```

4. **Iniciar la aplicación**:
   ```bash
   # Modo desarrollo
   npm run start:dev
   
   # Modo producción
   npm run build
   npm run start:prod
   ```

## Documentación de la API

Una vez iniciada la aplicación, puede acceder a la documentación interactiva (Swagger UI) en:
> **[http://localhost:3002/api/docs](http://localhost:3002/api/docs)**

### Endpoints Principales

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `POST` | `/api/ca` | Crear una nueva Autoridad Certificadora Raíz |
| `GET` | `/api/ca/:id/certificate` | Descargar el certificado público de la CA (.crt) |
| `POST` | `/api/certificates/csr` | Generar una nueva CSR y llave privada |
| `POST` | `/api/certificates/sign` | Firmar un CSR con una CA específica |
| `DELETE` | `/api/certificates/:id` | Revocar un certificado emitido |
| `GET` | `/api/revocation/crl` | Descargar la lista de revocación (CRL) de una CA |

## Despliegue con Docker

El proyecto incluye configuración para Docker. Para desplegar el servicio:

```bash
docker-compose up --build -d
```

*Nota: La configuración por defecto está preparada para conectar el contenedor con una base de datos PostgreSQL que se encuentre corriendo en la máquina host.*

## Consideraciones de Seguridad

- **Encriptación en Reposo**: Ninguna llave privada se guarda en texto plano en la base de datos. Se utiliza un vector de inicialización (IV) único por cada registro.
- **Validación Estricta**: Se utiliza `class-validator` para asegurar que los parámetros de los certificados cumplan con los estándares X.509.
