# Certificate Authority Management API

This API allows for the creation and management of a Certificate Authority (CA) and End Entity certificates, including full digital signing functionality.

## Features

- **CA Management**: Create root self-signed certificates, manage keys, and store them securely (encrypted).
- **Certificate Management**: Generate CSRs, sign certificates with a CA, and manage issued certificates.
- **Revocation**: Revoke certificates and generate/check CRLs.
- **Security**: Private keys are encrypted in the database using AES-256-CBC.
- **Documentation**: Integrated Swagger UI for API testing and documentation.

## Tech Stack

- **Framework**: NestJS
- **Language**: TypeScript
- **Database**: PostgreSQL (TypeORM)
- **Crypto**: node-forge, crypto (native)
- **Docs**: Swagger/OpenAPI

## Prerequisites

- Node.js (v24 or higher recommended)
- PostgreSQL installation (listening on port 5435 as per current config)

## Getting Started

1.  **Clone the repository** (or navigate to the project folder).
2.  **Install dependencies**:
    ```bash
    npm install
    ```
3.  **Configure environment**:
    Check the `.env` file for database and encryption settings.
4.  **Create the database**:
    ```bash
    node create-db.js
    ```
5.  **Run the application**:
    ```bash
    npm run start:dev
    ```
6.  **Access Documentation**:
    Open [http://localhost:3002/api/docs](http://localhost:3002/api/docs) in your browser.

## API Endpoints

### CA
- `POST /api/ca`: Create new Root CA.
- `GET /api/ca`: List all CAs.
- `GET /api/ca/:id/certificate`: Download CA certificate.

### Certificates
- `POST /api/certificates/csr`: Generate a CSR and private key.
- `POST /api/certificates/sign`: Sign a CSR with a selected CA.
- `GET /api/certificates`: List all issued certificates.
- `DELETE /api/certificates/:id`: Revoke a certificate.

### Revocation
- `GET /api/revocation/crl?caId=...`: Download current CRL for a CA.
- `POST /api/revocation/check`: Check certificate status.

## Deployment with Docker

```bash
docker-compose up --build
```

The API will be available at `http://localhost:3002`.
